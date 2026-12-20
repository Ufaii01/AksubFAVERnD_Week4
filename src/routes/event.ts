import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import EventController from '../controllers/eventController';
import EmailController from '../controllers/emailController';
import { apiLimiter } from '../middleware/rateLimiter';
import { isEventOwner } from '../middleware/eventCheck';
import { uploadEventImage } from '../middleware/upload';

const eventRouter = Router();

eventRouter.use(apiLimiter);
// public
eventRouter.get('/events', authenticate, EventController.getAllEvents);
eventRouter.get('/events/:id', authenticate, EventController.getEventDetailById);

//organizer atmin
eventRouter.post('/events', authenticate, authorize('organizer'), uploadEventImage, EventController.createEvent);
eventRouter.put('/events/:id', authenticate, authorize('organizer', 'admin'), isEventOwner, uploadEventImage, EventController.updateEvent);
eventRouter.put('/events/:id/image', authenticate, authorize('organizer', 'admin'), isEventOwner, uploadEventImage, EventController.uploadEventImage);
eventRouter.delete('/events/:id', authenticate, authorize('organizer', 'admin'), isEventOwner, EventController.deleteEvent);
eventRouter.patch('/events/:id/publish', authenticate, authorize('organizer'), isEventOwner, EventController.publishEvent); 

//atmin
eventRouter.get('/admin/events', authenticate, authorize('admin'), EventController.getAllEvents);
eventRouter.put('/admin/events/:id', authenticate, authorize('admin'), uploadEventImage, EventController.updateEvent);       
eventRouter.delete('/admin/events/:id', authenticate, authorize('admin'), EventController.deleteEvent);   
eventRouter.get('/admin/users', authenticate, authorize('admin'), EventController.getAllUsers);
eventRouter.patch('/admin/users/:email', authenticate, authorize('admin'), EventController.updateUser);
eventRouter.post('/admin/emails', authenticate, authorize('admin'), EmailController.sendEmail);

export default eventRouter;