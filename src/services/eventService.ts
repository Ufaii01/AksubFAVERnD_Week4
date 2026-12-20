import { eventSchema, EventInput } from "../validations/eventValidation";
import EventRepository from "../repositories/eventRepository";
import AppError from "../utils/appError";
import { removeUpload } from "../utils/file";

class EventService {
    static getAllEvents = async (role: string) => {
        if (role === "admin") {
            return EventRepository.findAllEventsForAdmin();
        }
        return EventRepository.findAllEvents();
    };

    static getEventById = async (id: number) => {
        return EventRepository.findById(id);
    };

    static createEvent = async (eventData: EventInput, organizerId: number, image?: string) => {
        const validatedData = eventSchema.safeParse(eventData);
        if (!validatedData.success) {
            throw new AppError(validatedData.error.message, 400);
        }
        return EventRepository.create({ ...validatedData.data, organizerId, image });
    };

    static updateEvent = async (id: number, eventData: EventInput, image?: string) => {
        const existingEvent = await EventRepository.findById(id);
        if (!existingEvent) {
            throw new AppError("Event not found", 404);
        }
        const validatedData = eventSchema.safeParse(eventData);
        if (!validatedData.success) {
            throw new AppError(validatedData.error.message, 400);
        }
        const updatedEvent = await EventRepository.update(id, { ...validatedData.data, image });
        if (image) {
            await removeUpload(existingEvent.image);
        }
        return updatedEvent;
    };

    static updateEventImage = async (id: number, image: string) => {
        const existingEvent = await EventRepository.findById(id);
        if (!existingEvent) {
            throw new AppError("Event not found", 404);
        }
        const updatedEvent = await EventRepository.update(id, { image });
        await removeUpload(existingEvent.image);
        return updatedEvent;
    };

    static deleteEvent = async (id: number) => {
        const existingEvent = await EventRepository.findById(id);
        if (!existingEvent) {
            throw new AppError("Event not found", 404);
        }
        const deletedEvent = await EventRepository.delete(id);
        await removeUpload(existingEvent.image);
        return deletedEvent;
    };

    static getAllUsers = async () => {
        return EventRepository.findAllUsers();
    };

    static getUserByEmail = async (email: string) => {
        return EventRepository.findUserByEmail(email);
    };

    static updateUser = async (email: string, role: string) => {
        return EventRepository.updateUser(email, role);
    };

    static publishEvent = async (id: number) => {
        const existingEvent = await EventRepository.findById(id);
        if (!existingEvent) {
            throw new AppError("Event not found", 404);
        }
        return EventRepository.update(id, { isPublished: true });
    };
}

export default EventService;
