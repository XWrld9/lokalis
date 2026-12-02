// ── AGENT-OWNED: tRPC API surface ────────────────────────────────────────────
// Procédures fines : validation zod, appel de server/db.ts, mapping des erreurs.
// Auth fournie par _core — ne jamais réimplémenter les sessions.
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { router, publicProcedure, protectedProcedure } from "./_core/trpc";
import { authProvider, registerLocalUser, AuthError, EmailTakenError } from "./_core/auth";
import {
  storageCommit,
  storageDeleteOwned,
  storageListByOwner,
  storagePutUrl,
  StorageError,
} from "./_core/storage";
import * as q from "./db";

// ── Signature : téléverse le tracé (data URL) vers le stockage ───────────────
// Renvoie le chemin public (/app-storage/…) ou null si le tracé est absent.
async function storeSignature(dataUrl: string | undefined, ownerId: string): Promise<string | null> {
  if (!dataUrl) return null;
  const m = /^data:(image\/[a-z0-9.+-]+);base64,(.+)$/i.exec(dataUrl);
  if (!m) return null;
  try {
    const contentType = m[1];
    const buf = Buffer.from(m[2], "base64");
    const ext = contentType.split("/")[1].replace(/[^a-z0-9]/gi, "") || "png";
    const key = `${crypto.randomUUID()}-signature.${ext}`;
    const { uploadUrl, publicPath } = await storagePutUrl(key, contentType, { ownerId });
    const res = await fetch(uploadUrl, {
      method: "PUT",
      headers: { "Content-Type": contentType },
      body: buf,
    });
    if (!res.ok) return null;
    await storageCommit(key, { ownerId, name: `signature.${ext}` });
    return publicPath;
  } catch {
    return null;
  }
}

// ── Auth ────────────────────────────────────────────────────────────────────

const authRouter = router({
  me: publicProcedure.query(({ ctx }) => ctx.user),

  signup: publicProcedure
    .input(
      z.object({
        email: z.email(),
        password: z.string().min(8),
        name: z.string().optional(),
        role: z.enum(["bailleur", "locataire"]).default("locataire"),
        phone: z.string().optional(),
        city: z.string().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const user = await registerLocalUser(input.email, input.password, input.name);
        await authProvider().login(ctx.c, input.email, input.password);
        await q.upsertProfile({
          userId: user.id,
          role: input.role,
          fullName: input.name ?? null,
          phone: input.phone ?? null,
          city: input.city ?? null,
        });
        return user;
      } catch (e: unknown) {
        if (e instanceof EmailTakenError) throw new TRPCError({ code: "CONFLICT", message: e.message });
        throw e;
      }
    }),

  login: publicProcedure
    .input(z.object({ email: z.email(), password: z.string() }))
    .mutation(async ({ ctx, input }) => {
      try {
        return await authProvider().login(ctx.c, input.email, input.password);
      } catch (e) {
        if (e instanceof AuthError) throw new TRPCError({ code: "UNAUTHORIZED", message: e.message });
        throw e;
      }
    }),

  logout: publicProcedure.mutation(async ({ ctx }) => {
    await authProvider().logout(ctx.c);
    return { ok: true };
  }),
});

// ── Profil ──────────────────────────────────────────────────────────────────

const profileRouter = router({
  get: protectedProcedure.query(({ ctx }) => q.getProfile(ctx.user.id)),

  update: protectedProcedure
    .input(
      z.object({
        role: z.enum(["bailleur", "locataire"]).optional(),
        fullName: z.string().optional(),
        phone: z.string().optional(),
        city: z.string().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const current = await q.getProfile(ctx.user.id);
      return q.upsertProfile({
        userId: ctx.user.id,
        role: input.role ?? current?.role ?? "locataire",
        fullName: input.fullName ?? current?.fullName ?? null,
        phone: input.phone ?? current?.phone ?? null,
        city: input.city ?? current?.city ?? null,
      });
    }),
});

// ── Garde : rôle bailleur ───────────────────────────────────────────────────

async function requireBailleur(userId: string) {
  const p = await q.getProfile(userId);
  if (!p || p.role !== "bailleur") {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Cet espace est réservé aux bailleurs. Changez de rôle dans votre profil.",
    });
  }
  return p;
}

// ── Biens ───────────────────────────────────────────────────────────────────

const propertyInput = z.object({
  title: z.string().min(3, "Le titre doit contenir au moins 3 caractères"),
  type: z.enum(["chambre", "studio", "appartement", "maison", "autre"]),
  description: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  quartier: z.string().optional(),
  rentAmount: z.number().int().min(0),
  charges: z.number().int().min(0).default(0),
  deposit: z.number().int().min(0).default(0),
  bedrooms: z.number().int().min(0).default(1),
  bathrooms: z.number().int().min(0).default(1),
  areaM2: z.number().int().min(0).optional(),
  furnished: z.boolean().default(false),
  availableFrom: z.string().optional(),
  status: z.enum(["brouillon", "publie", "loue"]).default("brouillon"),
});

const propertiesRouter = router({
  // Public : catalogue des biens publiés.
  listPublic: publicProcedure
    .input(
      z
        .object({
          type: z.string().optional(),
          city: z.string().optional(),
          maxRent: z.number().optional(),
          q: z.string().optional(),
        })
        .optional(),
    )
    .query(({ input }) => q.listPublicProperties(input ?? {})),

  cities: publicProcedure.query(() => q.listCities()),

  getPublic: publicProcedure
    .input(z.object({ id: z.uuid() }))
    .query(async ({ input }) => {
      const prop = await q.getPublicProperty(input.id);
      if (!prop) throw new TRPCError({ code: "NOT_FOUND", message: "Bien introuvable" });
      const revs = await q.listReviews(input.id);
      const avg = revs.length > 0 ? revs.reduce((s, r) => s + r.rating, 0) / revs.length : 0;
      return { ...prop, reviews: revs, averageRating: Math.round(avg * 10) / 10 };
    }),

  // Bailleur
  listMine: protectedProcedure.query(async ({ ctx }) => {
    await requireBailleur(ctx.user.id);
    return q.listOwnerProperties(ctx.user.id);
  }),

  getMine: protectedProcedure
    .input(z.object({ id: z.uuid() }))
    .query(async ({ ctx, input }) => {
      await requireBailleur(ctx.user.id);
      const prop = await q.getPropertyById(input.id);
      if (!prop || prop.ownerId !== ctx.user.id) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Bien introuvable" });
      }
      return prop;
    }),

  create: protectedProcedure.input(propertyInput).mutation(async ({ ctx, input }) => {
    await requireBailleur(ctx.user.id);
    return q.createProperty({
      ownerId: ctx.user.id,
      ...input,
      description: input.description ?? null,
      address: input.address ?? null,
      city: input.city ?? null,
      quartier: input.quartier ?? null,
      areaM2: input.areaM2 ?? null,
      availableFrom: input.availableFrom ?? null,
    });
  }),

  update: protectedProcedure
    .input(propertyInput.partial().extend({ id: z.uuid() }))
    .mutation(async ({ ctx, input }) => {
      await requireBailleur(ctx.user.id);
      const { id, ...patch } = input;
      const row = await q.updateProperty(id, ctx.user.id, patch);
      if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Bien introuvable" });
      return row;
    }),

  remove: protectedProcedure
    .input(z.object({ id: z.uuid() }))
    .mutation(async ({ ctx, input }) => {
      await requireBailleur(ctx.user.id);
      const ok = await q.deleteProperty(input.id, ctx.user.id);
      if (!ok) throw new TRPCError({ code: "NOT_FOUND", message: "Bien introuvable" });
      return { ok: true };
    }),

  addPhoto: protectedProcedure
    .input(z.object({ propertyId: z.uuid(), url: z.string().min(1), caption: z.string().optional() }))
    .mutation(async ({ ctx, input }) => {
      await requireBailleur(ctx.user.id);
      const row = await q.addPropertyPhoto({
        propertyId: input.propertyId,
        ownerId: ctx.user.id,
        url: input.url,
        caption: input.caption ?? null,
      });
      if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Bien introuvable" });
      return row;
    }),

  removePhoto: protectedProcedure
    .input(z.object({ photoId: z.uuid() }))
    .mutation(async ({ ctx, input }) => {
      await requireBailleur(ctx.user.id);
      const ok = await q.deletePropertyPhoto(input.photoId, ctx.user.id);
      if (!ok) throw new TRPCError({ code: "NOT_FOUND", message: "Photo introuvable" });
      return { ok: true };
    }),
});

// ── Demandes de location ────────────────────────────────────────────────────

const applicationsRouter = router({
  // Public : un visiteur peut envoyer une demande.
  submit: publicProcedure
    .input(
      z.object({
        propertyId: z.uuid(),
        fullName: z.string().min(2, "Indiquez votre nom"),
        email: z.email("Email invalide").optional(),
        phone: z.string().optional(),
        message: z.string().optional(),
        desiredMoveIn: z.string().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const row = await q.createApplication({
        propertyId: input.propertyId,
        fullName: input.fullName,
        email: input.email ?? null,
        phone: input.phone ?? null,
        message: input.message ?? null,
        desiredMoveIn: input.desiredMoveIn ?? null,
        applicantUserId: ctx.user?.id ?? null,
      });
      if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Bien introuvable" });
      return row;
    }),

  listMine: protectedProcedure.query(async ({ ctx }) => {
    await requireBailleur(ctx.user.id);
    return q.listApplications(ctx.user.id);
  }),

  listSent: protectedProcedure.query(({ ctx }) => q.listMyApplications(ctx.user.id)),

  setStatus: protectedProcedure
    .input(z.object({ id: z.uuid(), status: z.enum(["nouvelle", "acceptee", "refusee"]) }))
    .mutation(async ({ ctx, input }) => {
      await requireBailleur(ctx.user.id);
      const row = await q.setApplicationStatus(input.id, ctx.user.id, input.status);
      if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Demande introuvable" });
      return row;
    }),
});

// ── Locataires ──────────────────────────────────────────────────────────────

const tenantInput = z.object({
  fullName: z.string().min(2, "Nom requis"),
  email: z.string().optional(),
  phone: z.string().optional(),
  idNumber: z.string().optional(),
  profession: z.string().optional(),
  emergencyContact: z.string().optional(),
  notes: z.string().optional(),
});

const tenantsRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    await requireBailleur(ctx.user.id);
    return q.listTenants(ctx.user.id);
  }),

  create: protectedProcedure.input(tenantInput).mutation(async ({ ctx, input }) => {
    await requireBailleur(ctx.user.id);
    return q.createTenant({
      ownerId: ctx.user.id,
      fullName: input.fullName,
      email: input.email ?? null,
      phone: input.phone ?? null,
      idNumber: input.idNumber ?? null,
      profession: input.profession ?? null,
      emergencyContact: input.emergencyContact ?? null,
      notes: input.notes ?? null,
    });
  }),

  update: protectedProcedure
    .input(tenantInput.partial().extend({ id: z.uuid() }))
    .mutation(async ({ ctx, input }) => {
      await requireBailleur(ctx.user.id);
      const { id, ...patch } = input;
      const row = await q.updateTenant(id, ctx.user.id, patch);
      if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Locataire introuvable" });
      return row;
    }),

  remove: protectedProcedure
    .input(z.object({ id: z.uuid() }))
    .mutation(async ({ ctx, input }) => {
      await requireBailleur(ctx.user.id);
      const ok = await q.deleteTenant(input.id, ctx.user.id);
      if (!ok) throw new TRPCError({ code: "NOT_FOUND", message: "Locataire introuvable" });
      return { ok: true };
    }),
});

// ── Baux ────────────────────────────────────────────────────────────────────

const leaseInput = z.object({
  propertyId: z.uuid(),
  tenantId: z.uuid(),
  reference: z.string().min(1, "Référence requise"),
  startDate: z.string().min(1, "Date de début requise"),
  endDate: z.string().optional(),
  rentAmount: z.number().int().min(0),
  charges: z.number().int().min(0).default(0),
  deposit: z.number().int().min(0).default(0),
  paymentDay: z.number().int().min(1).max(28).default(1),
  status: z.enum(["brouillon", "actif", "termine"]).default("brouillon"),
});

const leasesRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    await requireBailleur(ctx.user.id);
    return q.listLeases(ctx.user.id);
  }),

  get: protectedProcedure
    .input(z.object({ id: z.uuid() }))
    .query(async ({ ctx, input }) => {
      await requireBailleur(ctx.user.id);
      const lease = await q.getLease(input.id, ctx.user.id);
      if (!lease) throw new TRPCError({ code: "NOT_FOUND", message: "Bail introuvable" });
      const [docs, pays] = await Promise.all([
        q.listDocumentsByLease(input.id, ctx.user.id),
        q.listPaymentsByLease(input.id, ctx.user.id),
      ]);
      return { ...lease, documents: docs, payments: pays };
    }),

  create: protectedProcedure.input(leaseInput).mutation(async ({ ctx, input }) => {
    await requireBailleur(ctx.user.id);
    return q.createLease({
      ownerId: ctx.user.id,
      ...input,
      endDate: input.endDate ?? null,
    });
  }),

  update: protectedProcedure
    .input(leaseInput.partial().extend({ id: z.uuid() }))
    .mutation(async ({ ctx, input }) => {
      await requireBailleur(ctx.user.id);
      const { id, ...patch } = input;
      const row = await q.updateLease(id, ctx.user.id, patch);
      if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Bail introuvable" });
      return row;
    }),

  remove: protectedProcedure
    .input(z.object({ id: z.uuid() }))
    .mutation(async ({ ctx, input }) => {
      await requireBailleur(ctx.user.id);
      const ok = await q.deleteLease(input.id, ctx.user.id);
      if (!ok) throw new TRPCError({ code: "NOT_FOUND", message: "Bail introuvable" });
      return { ok: true };
    }),

  signAsOwner: protectedProcedure
    .input(
      z.object({
        id: z.uuid(),
        signerName: z.string().min(2, "Saisissez votre nom complet"),
        signatureDataUrl: z.string().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await requireBailleur(ctx.user.id);
      const url = await storeSignature(input.signatureDataUrl, ctx.user.id);
      const row = await q.signLeaseAsOwner(input.id, ctx.user.id, input.signerName, url);
      if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Bail introuvable" });
      return row;
    }),

  // Locataire
  listMine: protectedProcedure.query(({ ctx }) => q.listTenantLeases(ctx.user.id, ctx.user.email)),

  myLease: protectedProcedure.query(async ({ ctx }) => {
    const rows = await q.listTenantLeases(ctx.user.id, ctx.user.email);
    return rows.find((l) => l.status === "actif") ?? rows[0] ?? null;
  }),

  signAsTenant: protectedProcedure
    .input(
      z.object({
        id: z.uuid(),
        signerName: z.string().min(2, "Saisissez votre nom complet"),
        signatureDataUrl: z.string().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const url = await storeSignature(input.signatureDataUrl, ctx.user.id);
      const row = await q.signLeaseAsTenant(input.id, ctx.user.id, ctx.user.email, input.signerName, url);
      if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Bail introuvable" });
      return row;
    }),
});

// ── Documents ───────────────────────────────────────────────────────────────

const documentsRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    await requireBailleur(ctx.user.id);
    return q.listDocuments(ctx.user.id);
  }),

  create: protectedProcedure
    .input(
      z.object({
        leaseId: z.uuid().optional(),
        propertyId: z.uuid().optional(),
        title: z.string().min(2, "Titre requis"),
        category: z.enum(["bail", "etat_des_lieux", "reglement", "piece_identite", "autre"]),
        fileUrl: z.string().optional(),
        requiresSignature: z.boolean().default(false),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await requireBailleur(ctx.user.id);
      return q.createDocument({
        ownerId: ctx.user.id,
        leaseId: input.leaseId ?? null,
        propertyId: input.propertyId ?? null,
        title: input.title,
        category: input.category,
        fileUrl: input.fileUrl ?? null,
        requiresSignature: input.requiresSignature,
      });
    }),

  remove: protectedProcedure
    .input(z.object({ id: z.uuid() }))
    .mutation(async ({ ctx, input }) => {
      await requireBailleur(ctx.user.id);
      const ok = await q.deleteDocument(input.id, ctx.user.id);
      if (!ok) throw new TRPCError({ code: "NOT_FOUND", message: "Document introuvable" });
      return { ok: true };
    }),

  // Locataire
  myDocuments: protectedProcedure.query(({ ctx }) =>
    q.listTenantDocuments(ctx.user.id, ctx.user.email),
  ),

  sign: protectedProcedure
    .input(
      z.object({
        id: z.uuid(),
        signerName: z.string().min(2, "Saisissez votre nom complet"),
        signatureDataUrl: z.string().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const url = await storeSignature(input.signatureDataUrl, ctx.user.id);
      const res = await q.signDocument({
        documentId: input.id,
        userId: ctx.user.id,
        email: ctx.user.email,
        signedName: input.signerName,
        signatureImageUrl: url,
      });
      if ("error" in res) {
        if (res.error === "not_found") throw new TRPCError({ code: "NOT_FOUND", message: "Document introuvable" });
        if (res.error === "forbidden") throw new TRPCError({ code: "FORBIDDEN", message: "Ce document ne vous concerne pas" });
        if (res.error === "already_signed") throw new TRPCError({ code: "CONFLICT", message: "Ce document est déjà signé" });
        throw new TRPCError({ code: "BAD_REQUEST", message: "Ce document n'est rattaché à aucun bail" });
      }
      return res.document;
    }),
});

// ── Paiements ───────────────────────────────────────────────────────────────

const paymentsRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    await requireBailleur(ctx.user.id);
    return q.listPayments(ctx.user.id);
  }),

  create: protectedProcedure
    .input(
      z.object({
        leaseId: z.uuid(),
        period: z.string().regex(/^\d{4}-\d{2}$/, "Période au format AAAA-MM"),
        amount: z.number().int().min(0),
        dueDate: z.string().min(1),
        status: z.enum(["attendu", "paye", "retard", "partiel"]).default("attendu"),
        method: z.enum(["espece", "mobile_money", "virement", "cheque"]).optional(),
        reference: z.string().optional(),
        note: z.string().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await requireBailleur(ctx.user.id);
      return q.createPayment({
        ownerId: ctx.user.id,
        leaseId: input.leaseId,
        period: input.period,
        amount: input.amount,
        dueDate: input.dueDate,
        status: input.status,
        method: input.method ?? null,
        reference: input.reference ?? null,
        note: input.note ?? null,
      });
    }),

  markPaid: protectedProcedure
    .input(
      z.object({
        id: z.uuid(),
        method: z.enum(["espece", "mobile_money", "virement", "cheque"]).default("espece"),
        reference: z.string().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await requireBailleur(ctx.user.id);
      const row = await q.updatePayment(input.id, ctx.user.id, {
        status: "paye",
        paidAt: new Date(),
        method: input.method,
        reference: input.reference ?? null,
      });
      if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Paiement introuvable" });
      return row;
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.uuid(),
        status: z.enum(["attendu", "paye", "retard", "partiel"]).optional(),
        amount: z.number().int().min(0).optional(),
        note: z.string().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await requireBailleur(ctx.user.id);
      const { id, ...patch } = input;
      const row = await q.updatePayment(id, ctx.user.id, patch);
      if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Paiement introuvable" });
      return row;
    }),

  remove: protectedProcedure
    .input(z.object({ id: z.uuid() }))
    .mutation(async ({ ctx, input }) => {
      await requireBailleur(ctx.user.id);
      const ok = await q.deletePayment(input.id, ctx.user.id);
      if (!ok) throw new TRPCError({ code: "NOT_FOUND", message: "Paiement introuvable" });
      return { ok: true };
    }),

  generateMonth: protectedProcedure
    .input(z.object({ period: z.string().regex(/^\d{4}-\d{2}$/) }))
    .mutation(async ({ ctx, input }) => {
      await requireBailleur(ctx.user.id);
      return q.generateMonthlyPayments(ctx.user.id, input.period);
    }),

  refreshOverdue: protectedProcedure.mutation(async ({ ctx }) => {
    await requireBailleur(ctx.user.id);
    const updated = await q.refreshOverduePayments(ctx.user.id);
    return { updated };
  }),

  // Locataire
  myPayments: protectedProcedure.query(({ ctx }) => q.listTenantPayments(ctx.user.id, ctx.user.email)),
});

// ── Avis ────────────────────────────────────────────────────────────────────

const reviewsRouter = router({
  listByProperty: publicProcedure
    .input(z.object({ propertyId: z.uuid() }))
    .query(({ input }) => q.listReviews(input.propertyId)),

  create: publicProcedure
    .input(
      z.object({
        propertyId: z.uuid(),
        authorName: z.string().min(2, "Indiquez votre nom"),
        rating: z.number().int().min(1).max(5),
        comment: z.string().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const row = await q.createReview({
        propertyId: input.propertyId,
        authorUserId: ctx.user?.id ?? null,
        authorName: input.authorName,
        rating: input.rating,
        comment: input.comment ?? null,
      });
      if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Bien introuvable" });
      return row;
    }),

  listMine: protectedProcedure.query(async ({ ctx }) => {
    await requireBailleur(ctx.user.id);
    return q.listOwnerReviews(ctx.user.id);
  }),

  remove: protectedProcedure
    .input(z.object({ id: z.uuid() }))
    .mutation(async ({ ctx, input }) => {
      await requireBailleur(ctx.user.id);
      const ok = await q.deleteReview(input.id, ctx.user.id);
      if (!ok) throw new TRPCError({ code: "NOT_FOUND", message: "Avis introuvable" });
      return { ok: true };
    }),
});

// ── Maintenance ─────────────────────────────────────────────────────────────

const maintenanceRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    await requireBailleur(ctx.user.id);
    return q.listMaintenance(ctx.user.id);
  }),

  setStatus: protectedProcedure
    .input(z.object({ id: z.uuid(), status: z.enum(["ouvert", "en_cours", "resolu"]) }))
    .mutation(async ({ ctx, input }) => {
      await requireBailleur(ctx.user.id);
      const row = await q.setMaintenanceStatus(input.id, ctx.user.id, input.status);
      if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Signalement introuvable" });
      return row;
    }),

  // Locataire
  myRequests: protectedProcedure.query(({ ctx }) => q.listTenantMaintenance(ctx.user.id)),

  create: protectedProcedure
    .input(
      z.object({
        title: z.string().min(3, "Décrivez le problème en quelques mots"),
        description: z.string().optional(),
        priority: z.enum(["basse", "normale", "haute"]).default("normale"),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const myLeases = await q.listTenantLeases(ctx.user.id, ctx.user.email);
      const active = myLeases.find((l) => l.status === "actif") ?? myLeases[0];
      if (!active) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Vous n'avez pas de bail actif : impossible d'ouvrir un signalement.",
        });
      }
      return q.createMaintenance({
        ownerId: active.ownerId,
        leaseId: active.id,
        tenantUserId: ctx.user.id,
        title: input.title,
        description: input.description ?? null,
        priority: input.priority,
      });
    }),
});

// ── Tableaux de bord ────────────────────────────────────────────────────────

const dashboardRouter = router({
  owner: protectedProcedure.query(async ({ ctx }) => {
    await requireBailleur(ctx.user.id);
    return q.ownerDashboard(ctx.user.id);
  }),

  tenant: protectedProcedure.query(({ ctx }) => q.tenantDashboard(ctx.user.id, ctx.user.email)),
});

// ── Fichiers (photos, documents, signatures) ────────────────────────────────

export function sanitizeBasename(name: string): string {
  const last = name.split(/[/\\]/).pop() ?? "";
  const dot = last.lastIndexOf(".");
  const rawStem = dot > 0 ? last.slice(0, dot) : last;
  const rawExt = dot > 0 ? last.slice(dot + 1) : "";
  const stem = rawStem.replace(/[^A-Za-z0-9._-]/g, "").replace(/^\.+/, "") || "upload";
  const ext = rawExt.replace(/[^A-Za-z0-9]/g, "").slice(0, 10);
  return ext ? `${stem}.${ext}` : stem;
}

const filesRouter = router({
  uploadUrl: protectedProcedure
    .input(z.object({ name: z.string().min(1), contentType: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      const key = `${crypto.randomUUID()}-${sanitizeBasename(input.name)}`;
      try {
        const { uploadUrl, publicPath } = await storagePutUrl(key, input.contentType, {
          ownerId: ctx.user.id,
        });
        return { key, uploadUrl, publicPath };
      } catch (e) {
        if (e instanceof StorageError && e.code === "failed") {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message:
              "Type de fichier refusé — formats acceptés : png, jpeg, gif, webp, avif, pdf, txt, csv, json, mp3, wav, mp4, webm",
          });
        }
        throw e;
      }
    }),

  commit: protectedProcedure
    .input(z.object({ key: z.string().min(1), name: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      try {
        return await storageCommit(input.key, { ownerId: ctx.user.id, name: input.name });
      } catch (e) {
        if (e instanceof StorageError && e.code === "not_found") {
          throw new TRPCError({ code: "NOT_FOUND", message: "Envoi introuvable — l'upload a-t-il abouti ?" });
        }
        if (e instanceof StorageError && e.code === "forbidden") {
          throw new TRPCError({ code: "FORBIDDEN", message: "Ce fichier appartient à un autre compte" });
        }
        throw e;
      }
    }),

  list: protectedProcedure.query(({ ctx }) => storageListByOwner(ctx.user.id)),

  remove: protectedProcedure
    .input(z.object({ key: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      try {
        return await storageDeleteOwned(ctx.user.id, input.key);
      } catch (e) {
        if (e instanceof StorageError && e.code === "forbidden") {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Clé de fichier invalide" });
        }
        throw e;
      }
    }),
});

export const appRouter = router({
  auth: authRouter,
  profile: profileRouter,
  properties: propertiesRouter,
  applications: applicationsRouter,
  tenants: tenantsRouter,
  leases: leasesRouter,
  documents: documentsRouter,
  payments: paymentsRouter,
  reviews: reviewsRouter,
  maintenance: maintenanceRouter,
  dashboard: dashboardRouter,
  files: filesRouter,
});

export type AppRouter = typeof appRouter;
