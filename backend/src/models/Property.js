const pool = require("../config/db");

function safeJson(val, fallback) {
  if (!val) return fallback;
  if (typeof val === 'object') return val;
  try { return JSON.parse(val); } catch { return fallback; }
}

function normaliseProperty(row) {
  return {
    id:            row.id,
    _id:           String(row.id),
    title:         row.name,
    name:          row.name,
    description:   row.description || "",
    address:       row.neighborhood,
    city:          row.city,
    region:        row.neighborhood,
    neighborhood:  row.neighborhood,
    type:          "Property",
    totalRooms:    row.totalRooms,
    occupiedRooms: row.occupiedRooms,
    amenities:     safeJson(row.amenities, []),
    images:        safeJson(row.images, []),
    landlord:      String(row.landlordId),
    createdAt:     row.createdAt,
    updatedAt:     row.updatedAt,
    rooms:         [],
  };
}

function normaliseRoom(row) {
  return {
    id:             row.id,
    _id:            String(row.id),
    propertyId:     row.propertyId,
    roomNumber:     row.roomNumber,
    type:           row.roomType,
    roomType:       row.roomType,
    capacity:       row.capacity,
    price:          parseFloat(row.monthlyRent) || 0,
    monthlyRent:    parseFloat(row.monthlyRent) || 0,
    cautionDeposit: row.cautionDeposit,
    isAvailable:    Boolean(row.isAvailable) && !Boolean(row.occupied),
    occupied:       Boolean(row.occupied),
    description:    row.description || "",
    images:         safeJson(row.images, []),
  };
}

function attachRooms(properties, rooms) {
  const map = new Map(properties.map((p) => [p.id, p]));
  for (const room of rooms) {
    const prop = map.get(room.propertyId);
    if (!prop) continue;
    prop.rooms.push(normaliseRoom(room));
    if (prop.type === "Property" && room.roomType) prop.type = room.roomType;
  }
  // Compute occupancy from actual room records, not mutable counters.
  for (const prop of map.values()) {
    prop.totalRooms = prop.rooms.length;
    prop.occupiedRooms = prop.rooms.filter(room => room.occupied).length;
  }
  // Sort in JS — no MySQL sort buffer needed
  for (const prop of map.values()) {
    prop.rooms.sort((a, b) => a.roomNumber.localeCompare(b.roomNumber));
  }
  return properties;
}

async function fetchRooms(propertyIds) {
  if (!propertyIds.length) return [];
  const placeholders = propertyIds.map(() => "?").join(",");
  // NO ORDER BY — sort happens in JS via attachRooms
  const [rows] = await pool.execute(
    `SELECT id, propertyId, roomNumber, roomType, capacity, monthlyRent,
            cautionDeposit, isAvailable, description, images,
            EXISTS (SELECT 1 FROM bookings b WHERE b.roomId = rooms.id AND b.status = 'active' AND b.startDate <= CURRENT_DATE AND (b.endDate IS NULL OR b.endDate > CURRENT_DATE)) AS occupied
     FROM rooms WHERE propertyId IN (${placeholders})`,
    propertyIds
  );
  return rows;
}

class Property {
  static async create(landlordId, name, city, neighborhood, latitude, longitude, description, totalRooms, amenities, images = []) {
    const [result] = await pool.execute(
      `INSERT INTO properties
         (landlordId, name, city, neighborhood, latitude, longitude,
          description, totalRooms, amenities, images)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [landlordId, name, city, neighborhood,
       latitude ?? null, longitude ?? null,
       description, totalRooms,
       JSON.stringify(amenities || []),
       JSON.stringify(images || [])]
    );
    return result.insertId;
  }

  static async findById(id) {
    // Select only scalar columns — exclude images to keep row small
    const [rows] = await pool.execute(
      `SELECT id, landlordId, name, city, neighborhood, latitude, longitude,
              description, totalRooms, occupiedRooms, amenities, images,
              createdAt, updatedAt
       FROM properties WHERE id = ?`,
      [id]
    );
    if (!rows.length) return null;
    const prop = normaliseProperty(rows[0]);
    const rooms = await fetchRooms([prop.id]);
    attachRooms([prop], rooms);
    return prop;
  }

  static async findAll({
    city, neighborhood, search,
    minPrice, maxPrice, roomType, isAvailable,
    limit, offset,
  } = {}) {
    // No JOIN, no ORDER BY in SQL — both done in JS
    let query = `
      SELECT id, landlordId, name, city, neighborhood,
             description, totalRooms, occupiedRooms, amenities, images,
             createdAt, updatedAt
      FROM properties WHERE 1=1
    `;
    const params = [];

    if (city)         { query += " AND city = ?";        params.push(String(city)); }
    if (neighborhood) { query += " AND neighborhood = ?"; params.push(String(neighborhood)); }
    if (search) {
      query += " AND (name LIKE ? OR city LIKE ? OR neighborhood LIKE ?)";
      const like = `%${search}%`;
      params.push(like, like, like);
    }

    // Apply room predicates before paging, using bound values only.
    const roomWhere = [];
    if (minPrice !== undefined && minPrice !== "") { const n = Number(minPrice); if (Number.isFinite(n) && n >= 0) { roomWhere.push("r.monthlyRent >= ?"); params.push(n); } }
    if (maxPrice !== undefined && maxPrice !== "") { const n = Number(maxPrice); if (Number.isFinite(n) && n >= 0) { roomWhere.push("r.monthlyRent <= ?"); params.push(n); } }
    if (roomType) { roomWhere.push("r.roomType = ?"); params.push(String(roomType)); }
    if (isAvailable !== undefined && isAvailable !== "") {
      const avail = isAvailable === true || isAvailable === "true" || isAvailable === "1";
      roomWhere.push((avail ? "" : "NOT ") + "(r.isAvailable = TRUE AND NOT EXISTS (SELECT 1 FROM bookings b WHERE b.roomId = r.id AND b.status = 'active' AND b.startDate <= CURRENT_DATE AND (b.endDate IS NULL OR b.endDate > CURRENT_DATE)))");
    }
    if (roomWhere.length) query += " AND EXISTS (SELECT 1 FROM rooms r WHERE r.propertyId = properties.id AND " + roomWhere.join(" AND ") + ")";
    const pageSize = Number(limit ?? 50);
    const pageOffset = Number(offset ?? 0);
    if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100 || !Number.isSafeInteger(pageOffset) || pageOffset < 0) {
      throw Object.assign(new Error("Invalid pagination (limit 1–100, offset >= 0)"), {statusCode: 400});
    }
    query += " ORDER BY createdAt DESC, id DESC LIMIT ? OFFSET ?";
    params.push(pageSize, pageOffset);

    const [propRows] = await pool.execute(query, params);
    if (!propRows.length) return [];

    const properties = propRows.map(normaliseProperty);
    const rooms = await fetchRooms(properties.map((p) => p.id));
    // Full inventory drives counts; filters select properties with at least one matching room.
    attachRooms(properties, rooms);
    return properties;
  }

  static async update(id, { name, city, neighborhood, latitude, longitude, description, totalRooms, amenities, images }) {
    const [result] = await pool.execute(
      `UPDATE properties
       SET name=?, city=?, neighborhood=?, latitude=?, longitude=?,
           description=?, totalRooms=?, amenities=?, images=?
       WHERE id=?`,
      [name, city, neighborhood,
       latitude ?? null, longitude ?? null,
       description, totalRooms,
       JSON.stringify(amenities || []),
       JSON.stringify(images || []),
       id]
    );
    return result.affectedRows;
  }

  static async delete(id) {
    const [result] = await pool.execute("DELETE FROM properties WHERE id = ? AND NOT EXISTS (SELECT 1 FROM rooms WHERE propertyId = properties.id)", [id]);
    if (!result.affectedRows) throw Object.assign(new Error("Remove unbooked rooms before deleting a property"), {statusCode:409});
    return result.affectedRows;
  }

  static async findByLandlordId(landlordId) {
    // Simple query — no JOIN, no ORDER BY, no sort buffer pressure at all
    const [propRows] = await pool.execute(
      `SELECT id, landlordId, name, city, neighborhood,
              description, totalRooms, occupiedRooms, amenities, images,
              createdAt, updatedAt
       FROM properties WHERE landlordId = ?`,
      [landlordId]
    );
    if (!propRows.length) return [];

    const properties = propRows.map(normaliseProperty);
    const rooms = await fetchRooms(properties.map((p) => p.id));
    attachRooms(properties, rooms);

    // Sort newest-first in JS
    properties.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return properties;
  }
}

module.exports = Property;
