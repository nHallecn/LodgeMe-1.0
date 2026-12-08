-- MySQL 8.0.16+; execute against a BACKED UP staging copy first, then in a maintenance window.
-- One-time migration for the original lodgeme_complete_db_setup.sql schema.
-- DDL autocommits. Stop on any error; do not rerun completed statements.
-- Preflight: every query below must return zero rows. Resolve discrepancies manually; never delete financial records to force this migration.
SELECT email, COUNT(*) FROM users WHERE email IS NOT NULL GROUP BY email HAVING COUNT(*) > 1;
SELECT id FROM rooms WHERE monthlyRent <= 0 OR capacity <= 0 OR cautionDeposit < 0;
SELECT id FROM bookings WHERE endDate IS NOT NULL AND endDate <= startDate;
SELECT a.id, b.id FROM bookings a JOIN bookings b ON a.roomId=b.roomId AND a.id<b.id
 WHERE a.status='active' AND b.status='active' AND (a.endDate IS NULL OR b.startDate<a.endDate)
 AND (b.endDate IS NULL OR a.startDate<b.endDate);
SELECT id FROM payments WHERE amount <= 0;
SELECT id FROM invoices WHERE amount <= 0;
SELECT f.id FROM payments f JOIN bookings b ON b.id=f.bookingId JOIN rooms r ON r.id=b.roomId JOIN properties p ON p.id=r.propertyId WHERE f.landlordId<>p.landlordId;
SELECT f.id FROM invoices f JOIN bookings b ON b.id=f.bookingId JOIN rooms r ON r.id=b.roomId JOIN properties p ON p.id=r.propertyId WHERE f.landlordId<>p.landlordId;
SELECT propertyId,userId,COUNT(*) FROM reviews GROUP BY propertyId,userId HAVING COUNT(*)>1;
-- Confirm original auto-generated constraint names with SHOW CREATE TABLE before running.
ALTER TABLE users ADD CONSTRAINT unique_users_email UNIQUE (email), ALTER COLUMN password DROP DEFAULT;
ALTER TABLE properties DROP FOREIGN KEY properties_ibfk_1,
 ADD CONSTRAINT fk_property_landlord FOREIGN KEY (landlordId) REFERENCES users(id) ON DELETE RESTRICT;
ALTER TABLE rooms DROP FOREIGN KEY rooms_ibfk_1,
 ADD CONSTRAINT fk_room_property FOREIGN KEY (propertyId) REFERENCES properties(id) ON DELETE RESTRICT,
 ADD CONSTRAINT chk_room_rent CHECK (monthlyRent > 0),
 ADD CONSTRAINT chk_room_capacity CHECK (capacity > 0),
 ADD CONSTRAINT chk_room_deposit CHECK (cautionDeposit >= 0);
ALTER TABLE bookings DROP FOREIGN KEY bookings_ibfk_1, DROP FOREIGN KEY bookings_ibfk_2,
 ADD CONSTRAINT fk_booking_guest FOREIGN KEY (guestId) REFERENCES users(id) ON DELETE RESTRICT,
 ADD CONSTRAINT fk_booking_room FOREIGN KEY (roomId) REFERENCES rooms(id) ON DELETE RESTRICT,
 ADD CONSTRAINT chk_booking_dates CHECK (endDate IS NULL OR endDate > startDate),
 ADD INDEX idx_booking_overlap (roomId,status,startDate,endDate);
ALTER TABLE payments DROP FOREIGN KEY payments_ibfk_1, DROP FOREIGN KEY payments_ibfk_2,
 ADD CONSTRAINT fk_payment_booking FOREIGN KEY (bookingId) REFERENCES bookings(id) ON DELETE RESTRICT,
 ADD CONSTRAINT fk_payment_landlord FOREIGN KEY (landlordId) REFERENCES users(id) ON DELETE RESTRICT,
 ADD CONSTRAINT chk_payment_amount CHECK (amount > 0);
ALTER TABLE invoices DROP FOREIGN KEY invoices_ibfk_1, DROP FOREIGN KEY invoices_ibfk_2,
 ADD CONSTRAINT fk_invoice_booking FOREIGN KEY (bookingId) REFERENCES bookings(id) ON DELETE RESTRICT,
 ADD CONSTRAINT fk_invoice_landlord FOREIGN KEY (landlordId) REFERENCES users(id) ON DELETE RESTRICT,
 ADD CONSTRAINT chk_invoice_amount CHECK (amount > 0);
ALTER TABLE reviews ADD CONSTRAINT unique_property_reviewer UNIQUE (propertyId,userId);
