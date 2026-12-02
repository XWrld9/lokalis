// ── AGENT-OWNED: business data-access ────────────────────────────────────────
// Toutes les requêtes sont filtrées par le propriétaire (ownerId) ou par
// l'utilisateur locataire, pour qu'un compte ne puisse jamais lire les données
// d'un autre.
import { and, asc, desc, eq, inArray, or, sql } from "drizzle-orm";
import { db } from "./_core/db";
import {
  applications,
  documents,
  leases,
  maintenanceRequests,
  payments,
  profiles,
  properties,
  propertyPhotos,
  reviews,
  tenants,
} from "../drizzle/schema";

// ── Profils ─────────────────────────────────────────────────────────────────

export async function getProfile(userId: string) {
  const [row] = await db.select().from(profiles).where(eq(profiles.userId, userId)).limit(1);
  return row ?? null;
}

export async function upsertProfile(input: {
  userId: string;
  role: string;
  fullName?: string | null;
  phone?: string | null;
  city?: string | null;
}) {
  const [row] = await db
    .insert(profiles)
    .values({
      userId: input.userId,
      role: input.role,
      fullName: input.fullName ?? null,
      phone: input.phone ?? null,
      city: input.city ?? null,
    })
    .onConflictDoUpdate({
      target: profiles.userId,
      set: {
        role: input.role,
        fullName: input.fullName ?? null,
        phone: input.phone ?? null,
        city: input.city ?? null,
      },
    })
    .returning();
  return row;
}

// ── Biens ───────────────────────────────────────────────────────────────────

export type PropertyWithPhotos = Awaited<ReturnType<typeof listPublicProperties>>[number];

async function attachPhotos<T extends { id: string }>(rows: T[]) {
  if (rows.length === 0) return rows.map((r) => ({ ...r, photos: [] as { id: string; url: string; caption: string | null }[] }));
  const ids = rows.map((r) => r.id);
  const photos = await db
    .select()
    .from(propertyPhotos)
    .where(inArray(propertyPhotos.propertyId, ids))
    .orderBy(asc(propertyPhotos.sortOrder), asc(propertyPhotos.createdAt));
  return rows.map((r) => ({
    ...r,
    photos: photos
      .filter((p) => p.propertyId === r.id)
      .map((p) => ({ id: p.id, url: p.url, caption: p.caption })),
  }));
}

export async function listPublicProperties(filters: {
  type?: string;
  city?: string;
  maxRent?: number;
  q?: string;
}) {
  const conds = [eq(properties.status, "publie")];
  if (filters.type) conds.push(eq(properties.type, filters.type));
  if (filters.city) conds.push(eq(properties.city, filters.city));
  if (filters.maxRent) conds.push(sql`${properties.rentAmount} <= ${filters.maxRent}`);
  if (filters.q) {
    const like = `%${filters.q}%`;
    conds.push(
      or(
        sql`${properties.title} ILIKE ${like}`,
        sql`${properties.city} ILIKE ${like}`,
        sql`${properties.quartier} ILIKE ${like}`,
      )!,
    );
  }
  const rows = await db
    .select()
    .from(properties)
    .where(and(...conds))
    .orderBy(desc(properties.createdAt))
    .limit(60);
  return attachPhotos(rows);
}

export async function listOwnerProperties(ownerId: string) {
  const rows = await db
    .select()
    .from(properties)
    .where(eq(properties.ownerId, ownerId))
    .orderBy(desc(properties.createdAt));
  return attachPhotos(rows);
}

export async function getPropertyById(id: string) {
  const [row] = await db.select().from(properties).where(eq(properties.id, id)).limit(1);
  if (!row) return null;
  const photos = await db
    .select()
    .from(propertyPhotos)
    .where(eq(propertyPhotos.propertyId, id))
    .orderBy(asc(propertyPhotos.sortOrder), asc(propertyPhotos.createdAt));
  return { ...row, photos };
}

export async function getPublicProperty(id: string) {
  const row = await getPropertyById(id);
  if (!row || row.status !== "publie") return null;
  return row;
}

export async function createProperty(input: {
  ownerId: string;
  title: string;
  type: string;
  description?: string | null;
  address?: string | null;
  city?: string | null;
  quartier?: string | null;
  rentAmount: number;
  charges: number;
  deposit: number;
  bedrooms: number;
  bathrooms: number;
  areaM2?: number | null;
  furnished: boolean;
  availableFrom?: string | null;
  status: string;
}) {
  const [row] = await db.insert(properties).values(input).returning();
  return row;
}

export async function updateProperty(
  id: string,
  ownerId: string,
  patch: Partial<{
    title: string;
    type: string;
    description: string | null;
    address: string | null;
    city: string | null;
    quartier: string | null;
    rentAmount: number;
    charges: number;
    deposit: number;
    bedrooms: number;
    bathrooms: number;
    areaM2: number | null;
    furnished: boolean;
    availableFrom: string | null;
    status: string;
  }>,
) {
  const [row] = await db
    .update(properties)
    .set(patch)
    .where(and(eq(properties.id, id), eq(properties.ownerId, ownerId)))
    .returning();
  return row ?? null;
}

export async function deleteProperty(id: string, ownerId: string) {
  const rows = await db
    .delete(properties)
    .where(and(eq(properties.id, id), eq(properties.ownerId, ownerId)))
    .returning();
  return rows.length > 0;
}

export async function addPropertyPhoto(input: {
  propertyId: string;
  ownerId: string;
  url: string;
  caption?: string | null;
}) {
  // Vérifie la propriété du bien avant d'ajouter la photo.
  const [prop] = await db
    .select({ id: properties.id })
    .from(properties)
    .where(and(eq(properties.id, input.propertyId), eq(properties.ownerId, input.ownerId)))
    .limit(1);
  if (!prop) return null;
  const [row] = await db
    .insert(propertyPhotos)
    .values({
      propertyId: input.propertyId,
      url: input.url,
      caption: input.caption ?? null,
    })
    .returning();
  return row;
}

export async function deletePropertyPhoto(photoId: string, ownerId: string) {
  const [photo] = await db
    .select({ propertyId: propertyPhotos.propertyId })
    .from(propertyPhotos)
    .where(eq(propertyPhotos.id, photoId))
    .limit(1);
  if (!photo) return false;
  const [prop] = await db
    .select({ id: properties.id })
    .from(properties)
    .where(and(eq(properties.id, photo.propertyId), eq(properties.ownerId, ownerId)))
    .limit(1);
  if (!prop) return false;
  await db.delete(propertyPhotos).where(eq(propertyPhotos.id, photoId));
  return true;
}

// ── Locataires ──────────────────────────────────────────────────────────────

export async function listTenants(ownerId: string) {
  return db.select().from(tenants).where(eq(tenants.ownerId, ownerId)).orderBy(desc(tenants.createdAt));
}

export async function createTenant(input: {
  ownerId: string;
  fullName: string;
  email?: string | null;
  phone?: string | null;
  idNumber?: string | null;
  profession?: string | null;
  emergencyContact?: string | null;
  notes?: string | null;
}) {
  const [row] = await db.insert(tenants).values(input).returning();
  return row;
}

export async function updateTenant(
  id: string,
  ownerId: string,
  patch: Partial<{
    fullName: string;
    email: string | null;
    phone: string | null;
    idNumber: string | null;
    profession: string | null;
    emergencyContact: string | null;
    notes: string | null;
  }>,
) {
  const [row] = await db
    .update(tenants)
    .set(patch)
    .where(and(eq(tenants.id, id), eq(tenants.ownerId, ownerId)))
    .returning();
  return row ?? null;
}

export async function deleteTenant(id: string, ownerId: string) {
  const rows = await db
    .delete(tenants)
    .where(and(eq(tenants.id, id), eq(tenants.ownerId, ownerId)))
    .returning();
  return rows.length > 0;
}

// ── Demandes de location ────────────────────────────────────────────────────

export async function createApplication(input: {
  propertyId: string;
  fullName: string;
  email?: string | null;
  phone?: string | null;
  message?: string | null;
  desiredMoveIn?: string | null;
  applicantUserId?: string | null;
}) {
  const [prop] = await db
    .select({ ownerId: properties.ownerId, status: properties.status })
    .from(properties)
    .where(eq(properties.id, input.propertyId))
    .limit(1);
  if (!prop) return null;
  const [row] = await db
    .insert(applications)
    .values({
      propertyId: input.propertyId,
      ownerId: prop.ownerId,
      applicantUserId: input.applicantUserId ?? null,
      fullName: input.fullName,
      email: input.email ?? null,
      phone: input.phone ?? null,
      message: input.message ?? null,
      desiredMoveIn: input.desiredMoveIn ?? null,
    })
    .returning();
  return row;
}

export async function listApplications(ownerId: string) {
  const rows = await db
    .select({
      app: applications,
      propertyTitle: properties.title,
      propertyCity: properties.city,
    })
    .from(applications)
    .leftJoin(properties, eq(applications.propertyId, properties.id))
    .where(eq(applications.ownerId, ownerId))
    .orderBy(desc(applications.createdAt));
  return rows.map((r) => ({ ...r.app, propertyTitle: r.propertyTitle, propertyCity: r.propertyCity }));
}

export async function listMyApplications(userId: string) {
  const rows = await db
    .select({
      app: applications,
      propertyTitle: properties.title,
      propertyCity: properties.city,
      propertyQuartier: properties.quartier,
    })
    .from(applications)
    .leftJoin(properties, eq(applications.propertyId, properties.id))
    .where(eq(applications.applicantUserId, userId))
    .orderBy(desc(applications.createdAt));
  return rows.map((r) => ({
    ...r.app,
    propertyTitle: r.propertyTitle,
    propertyCity: r.propertyCity,
    propertyQuartier: r.propertyQuartier,
  }));
}

export async function setApplicationStatus(id: string, ownerId: string, status: string) {
  const [row] = await db
    .update(applications)
    .set({ status })
    .where(and(eq(applications.id, id), eq(applications.ownerId, ownerId)))
    .returning();
  return row ?? null;
}

// ── Baux ────────────────────────────────────────────────────────────────────

export async function listLeases(ownerId: string) {
  const rows = await db
    .select({
      lease: leases,
      propertyTitle: properties.title,
      propertyCity: properties.city,
      tenantName: tenants.fullName,
      tenantEmail: tenants.email,
      tenantPhone: tenants.phone,
    })
    .from(leases)
    .leftJoin(properties, eq(leases.propertyId, properties.id))
    .leftJoin(tenants, eq(leases.tenantId, tenants.id))
    .where(eq(leases.ownerId, ownerId))
    .orderBy(desc(leases.createdAt));
  return rows.map((r) => ({
    ...r.lease,
    propertyTitle: r.propertyTitle,
    propertyCity: r.propertyCity,
    tenantName: r.tenantName,
    tenantEmail: r.tenantEmail,
    tenantPhone: r.tenantPhone,
  }));
}

export async function getLease(id: string, ownerId: string) {
  const [row] = await db
    .select({
      lease: leases,
      propertyTitle: properties.title,
      propertyCity: properties.city,
      propertyAddress: properties.address,
      propertyType: properties.type,
      tenantName: tenants.fullName,
      tenantEmail: tenants.email,
      tenantPhone: tenants.phone,
      tenantIdNumber: tenants.idNumber,
    })
    .from(leases)
    .leftJoin(properties, eq(leases.propertyId, properties.id))
    .leftJoin(tenants, eq(leases.tenantId, tenants.id))
    .where(and(eq(leases.id, id), eq(leases.ownerId, ownerId)))
    .limit(1);
  if (!row) return null;
  return {
    ...row.lease,
    propertyTitle: row.propertyTitle,
    propertyCity: row.propertyCity,
    propertyAddress: row.propertyAddress,
    propertyType: row.propertyType,
    tenantName: row.tenantName,
    tenantEmail: row.tenantEmail,
    tenantPhone: row.tenantPhone,
    tenantIdNumber: row.tenantIdNumber,
  };
}

export async function createLease(input: {
  ownerId: string;
  propertyId: string;
  tenantId: string;
  reference: string;
  startDate: string;
  endDate?: string | null;
  rentAmount: number;
  charges: number;
  deposit: number;
  paymentDay: number;
  status: string;
}) {
  const [row] = await db.insert(leases).values(input).returning();
  return row;
}

export async function updateLease(
  id: string,
  ownerId: string,
  patch: Partial<{
    reference: string;
    startDate: string;
    endDate: string | null;
    rentAmount: number;
    charges: number;
    deposit: number;
    paymentDay: number;
    status: string;
    signedByOwnerAt: Date | null;
  }>,
) {
  const [row] = await db
    .update(leases)
    .set(patch)
    .where(and(eq(leases.id, id), eq(leases.ownerId, ownerId)))
    .returning();
  return row ?? null;
}

export async function deleteLease(id: string, ownerId: string) {
  const rows = await db
    .delete(leases)
    .where(and(eq(leases.id, id), eq(leases.ownerId, ownerId)))
    .returning();
  return rows.length > 0;
}

// ── Baux du locataire ───────────────────────────────────────────────────────

/** Baux visibles par un locataire : rattachés à son compte, ou à son email. */
export async function listTenantLeases(userId: string, email: string) {
  const rows = await db
    .select({
      lease: leases,
      propertyTitle: properties.title,
      propertyCity: properties.city,
      propertyQuartier: properties.quartier,
      propertyAddress: properties.address,
      propertyType: properties.type,
      ownerName: profiles.fullName,
      ownerPhone: profiles.phone,
      tenantName: tenants.fullName,
    })
    .from(leases)
    .leftJoin(properties, eq(leases.propertyId, properties.id))
    .leftJoin(tenants, eq(leases.tenantId, tenants.id))
    .leftJoin(profiles, eq(leases.ownerId, profiles.userId))
    .where(
      or(
        eq(tenants.userId, userId),
        sql`lower(${tenants.email}) = ${email.toLowerCase()}`,
      ),
    )
    .orderBy(desc(leases.createdAt));
  return rows.map((r) => ({
    ...r.lease,
    propertyTitle: r.propertyTitle,
    propertyCity: r.propertyCity,
    propertyQuartier: r.propertyQuartier,
    propertyAddress: r.propertyAddress,
    propertyType: r.propertyType,
    ownerName: r.ownerName,
    ownerPhone: r.ownerPhone,
    tenantName: r.tenantName,
  }));
}

/** Vérifie qu'un bail appartient bien au locataire connecté. */
export async function assertTenantOwnsLease(leaseId: string, userId: string, email: string) {
  const [row] = await db
    .select({ id: leases.id, ownerId: leases.ownerId })
    .from(leases)
    .leftJoin(tenants, eq(leases.tenantId, tenants.id))
    .where(
      and(
        eq(leases.id, leaseId),
        or(eq(tenants.userId, userId), sql`lower(${tenants.email}) = ${email.toLowerCase()}`),
      ),
    )
    .limit(1);
  return row ?? null;
}

// ── Documents ───────────────────────────────────────────────────────────────

export async function listDocuments(ownerId: string) {
  const rows = await db
    .select({
      doc: documents,
      leaseReference: leases.reference,
      propertyTitle: properties.title,
    })
    .from(documents)
    .leftJoin(leases, eq(documents.leaseId, leases.id))
    .leftJoin(properties, eq(documents.propertyId, properties.id))
    .where(eq(documents.ownerId, ownerId))
    .orderBy(desc(documents.createdAt));
  return rows.map((r) => ({
    ...r.doc,
    leaseReference: r.leaseReference,
    propertyTitle: r.propertyTitle,
  }));
}

export async function listDocumentsByLease(leaseId: string, ownerId: string) {
  return db
    .select()
    .from(documents)
    .where(and(eq(documents.leaseId, leaseId), eq(documents.ownerId, ownerId)))
    .orderBy(desc(documents.createdAt));
}

export async function createDocument(input: {
  ownerId: string;
  leaseId?: string | null;
  propertyId?: string | null;
  title: string;
  category: string;
  fileUrl?: string | null;
  requiresSignature: boolean;
}) {
  const [row] = await db.insert(documents).values(input).returning();
  return row;
}

export async function deleteDocument(id: string, ownerId: string) {
  const rows = await db
    .delete(documents)
    .where(and(eq(documents.id, id), eq(documents.ownerId, ownerId)))
    .returning();
  return rows.length > 0;
}

/** Documents visibles par un locataire (ceux de ses baux). */
export async function listTenantDocuments(userId: string, email: string) {
  const myLeases = await listTenantLeases(userId, email);
  const ids = myLeases.map((l) => l.id);
  if (ids.length === 0) return [];
  const rows = await db
    .select()
    .from(documents)
    .where(inArray(documents.leaseId, ids))
    .orderBy(desc(documents.createdAt));
  return rows;
}

/** Signature en ligne : nom saisi + tracé manuscrit (image), horodaté. */
export async function signDocument(input: {
  documentId: string;
  userId: string;
  email: string;
  signedName: string;
  signatureImageUrl?: string | null;
}) {
  const [doc] = await db.select().from(documents).where(eq(documents.id, input.documentId)).limit(1);
  if (!doc) return { error: "not_found" as const };
  if (!doc.leaseId) return { error: "no_lease" as const };
  const owns = await assertTenantOwnsLease(doc.leaseId, input.userId, input.email);
  if (!owns) return { error: "forbidden" as const };
  if (doc.status === "signe") return { error: "already_signed" as const };
  const [row] = await db
    .update(documents)
    .set({
      status: "signe",
      signedName: input.signedName,
      signedAt: new Date(),
      signatureImageUrl: input.signatureImageUrl ?? null,
    })
    .where(eq(documents.id, input.documentId))
    .returning();
  return { document: row };
}

/** Le bailleur signe son côté du bail (nom saisi + tracé, horodaté). */
export async function signLeaseAsOwner(
  leaseId: string,
  ownerId: string,
  signedName: string,
  signatureUrl?: string | null,
) {
  const [row] = await db
    .update(leases)
    .set({
      signedByOwnerAt: new Date(),
      ownerSignedName: signedName,
      ownerSignatureUrl: signatureUrl ?? null,
    })
    .where(and(eq(leases.id, leaseId), eq(leases.ownerId, ownerId)))
    .returning();
  return row ?? null;
}

/** Le locataire signe son côté du bail (nom saisi + tracé, horodaté). */
export async function signLeaseAsTenant(
  leaseId: string,
  userId: string,
  email: string,
  signedName: string,
  signatureUrl?: string | null,
) {
  const owns = await assertTenantOwnsLease(leaseId, userId, email);
  if (!owns) return null;
  const [row] = await db
    .update(leases)
    .set({
      signedByTenantAt: new Date(),
      tenantSignedName: signedName,
      tenantSignatureUrl: signatureUrl ?? null,
    })
    .where(eq(leases.id, leaseId))
    .returning();
  return row ?? null;
}

// ── Paiements ───────────────────────────────────────────────────────────────

export async function listPayments(ownerId: string) {
  const rows = await db
    .select({
      payment: payments,
      leaseReference: leases.reference,
      propertyTitle: properties.title,
      tenantName: tenants.fullName,
    })
    .from(payments)
    .leftJoin(leases, eq(payments.leaseId, leases.id))
    .leftJoin(properties, eq(leases.propertyId, properties.id))
    .leftJoin(tenants, eq(leases.tenantId, tenants.id))
    .where(eq(payments.ownerId, ownerId))
    .orderBy(desc(payments.dueDate));
  return rows.map((r) => ({
    ...r.payment,
    leaseReference: r.leaseReference,
    propertyTitle: r.propertyTitle,
    tenantName: r.tenantName,
  }));
}

export async function listPaymentsByLease(leaseId: string, ownerId: string) {
  return db
    .select()
    .from(payments)
    .where(and(eq(payments.leaseId, leaseId), eq(payments.ownerId, ownerId)))
    .orderBy(desc(payments.dueDate));
}

export async function listTenantPayments(userId: string, email: string) {
  const myLeases = await listTenantLeases(userId, email);
  const ids = myLeases.map((l) => l.id);
  if (ids.length === 0) return [];
  const rows = await db
    .select()
    .from(payments)
    .where(inArray(payments.leaseId, ids))
    .orderBy(desc(payments.dueDate));
  return rows;
}

export async function createPayment(input: {
  ownerId: string;
  leaseId: string;
  period: string;
  amount: number;
  dueDate: string;
  status: string;
  method?: string | null;
  reference?: string | null;
  note?: string | null;
}) {
  const [row] = await db.insert(payments).values(input).returning();
  return row;
}

export async function updatePayment(
  id: string,
  ownerId: string,
  patch: Partial<{
    amount: number;
    dueDate: string;
    status: string;
    method: string | null;
    reference: string | null;
    note: string | null;
    paidAt: Date | null;
  }>,
) {
  const [row] = await db
    .update(payments)
    .set(patch)
    .where(and(eq(payments.id, id), eq(payments.ownerId, ownerId)))
    .returning();
  return row ?? null;
}

export async function deletePayment(id: string, ownerId: string) {
  const rows = await db
    .delete(payments)
    .where(and(eq(payments.id, id), eq(payments.ownerId, ownerId)))
    .returning();
  return rows.length > 0;
}

/**
 * Génère les échéances du mois pour tous les baux actifs du bailleur.
 * Idempotent : un bail qui a déjà une échéance pour cette période est ignoré.
 */
export async function generateMonthlyPayments(ownerId: string, period: string) {
  const activeLeases = await db
    .select()
    .from(leases)
    .where(and(eq(leases.ownerId, ownerId), eq(leases.status, "actif")));
  if (activeLeases.length === 0) return { created: 0, skipped: 0 };

  const existing = await db
    .select({ leaseId: payments.leaseId })
    .from(payments)
    .where(and(eq(payments.ownerId, ownerId), eq(payments.period, period)));
  const already = new Set(existing.map((e) => e.leaseId));

  const [year, month] = period.split("-").map(Number);
  const toCreate = activeLeases.filter((l) => !already.has(l.id));
  if (toCreate.length === 0) return { created: 0, skipped: activeLeases.length };

  const values = toCreate.map((l) => {
    const day = Math.min(Math.max(l.paymentDay, 1), 28);
    const dueDate = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    return {
      ownerId,
      leaseId: l.id,
      period,
      amount: l.rentAmount + l.charges,
      dueDate,
      status: "attendu",
    };
  });
  await db.insert(payments).values(values);
  return { created: values.length, skipped: already.size };
}

/** Passe en « retard » les échéances attendues dont la date est dépassée. */
export async function refreshOverduePayments(ownerId: string) {
  const today = new Date().toISOString().slice(0, 10);
  const rows = await db
    .update(payments)
    .set({ status: "retard" })
    .where(
      and(
        eq(payments.ownerId, ownerId),
        eq(payments.status, "attendu"),
        sql`${payments.dueDate} < ${today}`,
      ),
    )
    .returning();
  return rows.length;
}

// ── Avis ────────────────────────────────────────────────────────────────────

export async function listReviews(propertyId: string) {
  return db
    .select()
    .from(reviews)
    .where(and(eq(reviews.propertyId, propertyId), eq(reviews.published, true)))
    .orderBy(desc(reviews.createdAt));
}

export async function listOwnerReviews(ownerId: string) {
  const rows = await db
    .select({ review: reviews, propertyTitle: properties.title })
    .from(reviews)
    .innerJoin(properties, eq(reviews.propertyId, properties.id))
    .where(eq(properties.ownerId, ownerId))
    .orderBy(desc(reviews.createdAt));
  return rows.map((r) => ({ ...r.review, propertyTitle: r.propertyTitle }));
}

export async function createReview(input: {
  propertyId: string;
  authorUserId?: string | null;
  authorName: string;
  rating: number;
  comment?: string | null;
}) {
  const [prop] = await db
    .select({ id: properties.id })
    .from(properties)
    .where(eq(properties.id, input.propertyId))
    .limit(1);
  if (!prop) return null;
  const [row] = await db
    .insert(reviews)
    .values({
      propertyId: input.propertyId,
      authorUserId: input.authorUserId ?? null,
      authorName: input.authorName,
      rating: input.rating,
      comment: input.comment ?? null,
    })
    .returning();
  return row;
}

export async function deleteReview(id: string, ownerId: string) {
  const [row] = await db
    .select({ propertyId: reviews.propertyId })
    .from(reviews)
    .where(eq(reviews.id, id))
    .limit(1);
  if (!row) return false;
  const [prop] = await db
    .select({ id: properties.id })
    .from(properties)
    .where(and(eq(properties.id, row.propertyId), eq(properties.ownerId, ownerId)))
    .limit(1);
  if (!prop) return false;
  await db.delete(reviews).where(eq(reviews.id, id));
  return true;
}

// ── Maintenance ─────────────────────────────────────────────────────────────

export async function listMaintenance(ownerId: string) {
  const rows = await db
    .select({
      req: maintenanceRequests,
      propertyTitle: properties.title,
      tenantName: tenants.fullName,
    })
    .from(maintenanceRequests)
    .leftJoin(leases, eq(maintenanceRequests.leaseId, leases.id))
    .leftJoin(properties, eq(leases.propertyId, properties.id))
    .leftJoin(tenants, eq(leases.tenantId, tenants.id))
    .where(eq(maintenanceRequests.ownerId, ownerId))
    .orderBy(desc(maintenanceRequests.createdAt));
  return rows.map((r) => ({
    ...r.req,
    propertyTitle: r.propertyTitle,
    tenantName: r.tenantName,
  }));
}

export async function listTenantMaintenance(userId: string) {
  return db
    .select()
    .from(maintenanceRequests)
    .where(eq(maintenanceRequests.tenantUserId, userId))
    .orderBy(desc(maintenanceRequests.createdAt));
}

export async function createMaintenance(input: {
  ownerId: string;
  leaseId: string;
  tenantUserId: string;
  title: string;
  description?: string | null;
  priority: string;
}) {
  const [row] = await db.insert(maintenanceRequests).values(input).returning();
  return row;
}

export async function setMaintenanceStatus(id: string, ownerId: string, status: string) {
  const [row] = await db
    .update(maintenanceRequests)
    .set({ status })
    .where(and(eq(maintenanceRequests.id, id), eq(maintenanceRequests.ownerId, ownerId)))
    .returning();
  return row ?? null;
}

// ── Tableau de bord bailleur ────────────────────────────────────────────────

export async function ownerDashboard(ownerId: string) {
  const period = new Date().toISOString().slice(0, 7);

  const [props, allLeases, monthPayments, recentApps, maint] = await Promise.all([
    db.select().from(properties).where(eq(properties.ownerId, ownerId)),
    db.select().from(leases).where(eq(leases.ownerId, ownerId)),
    db
      .select()
      .from(payments)
      .where(and(eq(payments.ownerId, ownerId), eq(payments.period, period))),
    db
      .select({ app: applications, propertyTitle: properties.title })
      .from(applications)
      .leftJoin(properties, eq(applications.propertyId, properties.id))
      .where(eq(applications.ownerId, ownerId))
      .orderBy(desc(applications.createdAt))
      .limit(5),
    db
      .select()
      .from(maintenanceRequests)
      .where(and(eq(maintenanceRequests.ownerId, ownerId), eq(maintenanceRequests.status, "ouvert"))),
  ]);

  const activeLeases = allLeases.filter((l) => l.status === "actif");
  const occupiedPropertyIds = new Set(activeLeases.map((l) => l.propertyId));
  const published = props.filter((p) => p.status === "publie" || p.status === "loue");

  const revenueMonth = monthPayments
    .filter((p) => p.status === "paye")
    .reduce((s, p) => s + p.amount, 0);
  const expectedMonth = monthPayments.reduce((s, p) => s + p.amount, 0);
  const overdue = monthPayments.filter((p) => p.status === "retard");
  const overdueAmount = overdue.reduce((s, p) => s + p.amount, 0);

  return {
    period,
    totalProperties: props.length,
    publishedProperties: published.length,
    occupiedProperties: occupiedPropertyIds.size,
    occupancyRate: published.length > 0 ? Math.round((occupiedPropertyIds.size / published.length) * 100) : 0,
    activeLeases: activeLeases.length,
    revenueMonth,
    expectedMonth,
    overdueCount: overdue.length,
    overdueAmount,
    openMaintenance: maint.length,
    recentApplications: recentApps.map((r) => ({
      ...r.app,
      propertyTitle: r.propertyTitle,
    })),
  };
}

// ── Tableau de bord locataire ───────────────────────────────────────────────

export async function tenantDashboard(userId: string, email: string) {
  const myLeases = await listTenantLeases(userId, email);
  const active = myLeases.find((l) => l.status === "actif") ?? myLeases[0] ?? null;
  if (!active) {
    return { lease: null, nextPayment: null, pendingDocuments: 0, openMaintenance: 0, recentPayments: [] };
  }
  const [pays, docs, maint] = await Promise.all([
    db.select().from(payments).where(eq(payments.leaseId, active.id)).orderBy(desc(payments.dueDate)),
    db.select().from(documents).where(eq(documents.leaseId, active.id)),
    db
      .select()
      .from(maintenanceRequests)
      .where(and(eq(maintenanceRequests.leaseId, active.id), eq(maintenanceRequests.status, "ouvert"))),
  ]);
  const nextPayment = pays.find((p) => p.status !== "paye") ?? null;
  return {
    lease: active,
    nextPayment,
    pendingDocuments: docs.filter((d) => d.requiresSignature && d.status === "en_attente").length,
    openMaintenance: maint.length,
    recentPayments: pays.slice(0, 6),
  };
}

// ── Villes disponibles (filtre du catalogue) ────────────────────────────────

export async function listCities() {
  const rows = await db
    .selectDistinct({ city: properties.city })
    .from(properties)
    .where(and(eq(properties.status, "publie"), sql`${properties.city} is not null`));
  return rows.map((r) => r.city).filter((c): c is string => !!c).sort();
}
