import { pool } from "../../config/db.js";
import AppError from "../../utils/AppError.js";
import type { IBooking } from "./booking.interface.js";

const createBookingIntoDB = async (payload: IBooking, userId: number) => {
  const { event_id, tickets_booked } = payload;
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const eventResult = await client.query<{
      organizer_id: number;
      date: Date;
      available_seats: number;
      total_price: string;
    }>(
      `
      SELECT organizer_id, date, available_seats, price * $2::int AS total_price
      FROM events
      WHERE id = $1
      FOR UPDATE
      `,
      [event_id, tickets_booked],
    );
    const event = eventResult.rows[0];
    if (!event) {
      throw new AppError(404, "Event not found");
    }
    if (event.organizer_id === userId) {
      throw new AppError(403, "Organizers cannot book tickets for their own events");
    }
    if (event.date.getTime() <= Date.now()) {
      throw new AppError(400, "Cannot book tickets for an event that has already passed");
    }
    if (event.available_seats < tickets_booked) {
      throw new AppError(400, "Insufficient available seats for this event");
    }

    await client.query(
      `
      UPDATE events
      SET available_seats = available_seats - $1, updated_at = NOW()
      WHERE id = $2
      `,
      [tickets_booked, event_id],
    );

    const booking = await client.query(
      `
      INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
      VALUES ($1, $2, $3, $4, 'confirmed')
      RETURNING *
      `,
      [event_id, userId, tickets_booked, event.total_price],
    );

    await client.query("COMMIT");
    return booking.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

const getUserBookingsFromDB = async (userId: number) => {
  const result = await pool.query(
    `
    SELECT b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
           e.id AS event_id, e.title AS event_title,
           e.date AS event_date, e.location AS event_location
    FROM bookings b
    JOIN events e ON e.id = b.event_id
    WHERE b.attendee_id = $1
    ORDER BY b.created_at DESC, b.id DESC
    `,
    [userId],
  );

  return result.rows.map((row) => ({
    id: row.id,
    event: {
      id: row.event_id,
      title: row.event_title,
      date: row.event_date,
      location: row.event_location,
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at,
  }));
};

const cancelBookingIntoDB = async (id: string, userId: number) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const bookingResult = await client.query<{
      event_id: number;
      attendee_id: number;
      tickets_booked: number;
      status: string;
    }>(
      `
      SELECT event_id, attendee_id, tickets_booked, status
      FROM bookings
      WHERE id = $1
      FOR UPDATE
      `,
      [id],
    );
    const booking = bookingResult.rows[0];
    if (!booking) {
      throw new AppError(404, "Booking not found");
    }
    if (booking.attendee_id !== userId) {
      throw new AppError(403, "You are not allowed to cancel this booking");
    }
    if (booking.status === "cancelled") {
      throw new AppError(409, "Booking is already cancelled");
    }

    const eventResult = await client.query<{ date: Date }>(
      "SELECT date FROM events WHERE id = $1 FOR UPDATE",
      [booking.event_id],
    );
    const event = eventResult.rows[0];
    if (!event) {
      throw new AppError(404, "Event not found");
    }
    if (event.date.getTime() <= Date.now()) {
      throw new AppError(400, "Cannot cancel a booking after the event has started");
    }

    const cancelledBooking = await client.query(
      `
      UPDATE bookings
      SET status = 'cancelled', updated_at = NOW()
      WHERE id = $1
      RETURNING *
      `,
      [id],
    );

    await client.query(
      `
      UPDATE events
      SET available_seats = available_seats + $1, updated_at = NOW()
      WHERE id = $2
      `,
      [booking.tickets_booked, booking.event_id],
    );

    await client.query("COMMIT");
    return cancelledBooking.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const bookingService = {
  createBookingIntoDB,
  getUserBookingsFromDB,
  cancelBookingIntoDB,
};
