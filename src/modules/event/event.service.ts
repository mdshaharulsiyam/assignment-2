import { pool } from "../../config/db.js";
import { USER_ROLE, type TJwtPayload } from "../../types/index.js";
import AppError from "../../utils/AppError.js";
import type { IEvent, IUpdateEvent } from "./event.interface.js";

const createEventIntoDB = async (payload: IEvent, organizerId: number) => {
  const { title, description, category, date, location, total_seats, price } =
    payload;

  const result = await pool.query(
    `
  INSERT INTO events (title,description,category,date,location,total_seats,available_seats,price,organizer_id) VALUES
  ($1,$2,$3,$4,$5,$6,$6,$7,$8) RETURNING *
    `,
    [title, description, category, date, location, total_seats, price, organizerId],
  );

  return result.rows[0];
};

const getAllEventsFromDB = async (search?: string) => {
  if (search) {
    const result = await pool.query(
      `
    SELECT * FROM events
    WHERE title ILIKE $1 OR description ILIKE $1
    ORDER BY created_at DESC, id DESC
      `,
      [`%${search}%`],
    );
    return result.rows;
  }

  const result = await pool.query(`
    SELECT * FROM events ORDER BY created_at DESC, id DESC
      `);
  return result.rows;
};

const getSingleEventFromDB = async (id: string) => {
  const result = await pool.query(
    `
    SELECT e.*, u.id AS organizer_user_id, u.name AS organizer_name, u.email AS organizer_email
    FROM events e
    JOIN users u ON u.id = e.organizer_id
    WHERE e.id=$1
      `,
    [id],
  );

  if (result.rowCount === 0) {
    throw new AppError(404, "Event not found");
  }

  const row = result.rows[0];

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    date: row.date,
    location: row.location,
    total_seats: row.total_seats,
    available_seats: row.available_seats,
    price: row.price,
    organizer_id: row.organizer_id,
    organizer: {
      id: row.organizer_user_id,
      name: row.organizer_name,
      email: row.organizer_email,
    },
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
};


const updateEventIntoDB = async (
  id: string,
  user: TJwtPayload,
  payload: IUpdateEvent,
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const eventResult = await client.query<{ organizer_id: number }>(
      "SELECT organizer_id FROM events WHERE id = $1 FOR UPDATE",
      [id],
    );
    const event = eventResult.rows[0];
    if (!event) {
      throw new AppError(404, "Event not found");
    }
    if (user.role !== USER_ROLE.organizer || event.organizer_id !== user.id) {
      throw new AppError(403, "You are not allowed to update this event");
    }

    let availableSeats: number | undefined;
    if (payload.total_seats !== undefined) {
      const bookingResult = await client.query<{ sold: number }>(
        `
        SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
        FROM bookings
        WHERE event_id = $1 AND status = 'confirmed'
        `,
        [id],
      );
      const ticketsSold = bookingResult.rows[0]?.sold ?? 0;
      availableSeats = payload.total_seats - ticketsSold;

      if (availableSeats < 0) {
        throw new AppError(
          400,
          "Total seats cannot be lower than the tickets already sold",
        );
      }
    }

    const fields = {
      title: payload.title,
      description: payload.description,
      category: payload.category,
      date: payload.date,
      location: payload.location,
      total_seats: payload.total_seats,
      price: payload.price,
      available_seats: availableSeats,
    };
    const values: (string | number)[] = [id];
    const changes = ["updated_at = NOW()"];

    for (const [field, value] of Object.entries(fields)) {
      if (value !== undefined) {
        values.push(value);
        changes.push(`${field} = $${values.length}`);
      }
    }

    const updatedEvent = await client.query(
      `
      UPDATE events
      SET ${changes.join(", ")}
      WHERE id = $1
      RETURNING *
      `,
      values,
    );

    await client.query("COMMIT");
    return updatedEvent.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

const deleteEventFromDB = async (id: string, user: TJwtPayload) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const eventResult = await client.query<{ organizer_id: number }>(
      "SELECT organizer_id FROM events WHERE id = $1 FOR UPDATE",
      [id],
    );
    const event = eventResult.rows[0];
    if (!event) {
      throw new AppError(404, "Event not found");
    }
    if (user.role !== USER_ROLE.organizer || event.organizer_id !== user.id) {
      throw new AppError(403, "You are not allowed to delete this event");
    }

    const confirmedBooking = await client.query(
      `
      SELECT id FROM bookings
      WHERE event_id = $1 AND status = 'confirmed'
      LIMIT 1
      `,
      [id],
    );
    if (confirmedBooking.rows.length > 0) {
      throw new AppError(
        400,
        "Event cannot be deleted because it has confirmed bookings",
      );
    }

    await client.query("DELETE FROM events WHERE id = $1", [id]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const eventService = {
  createEventIntoDB,
  getAllEventsFromDB,
  getSingleEventFromDB,
  updateEventIntoDB,
  deleteEventFromDB,
};
