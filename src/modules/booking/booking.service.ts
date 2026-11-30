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

export const bookingService = {
  createBookingIntoDB,
};
