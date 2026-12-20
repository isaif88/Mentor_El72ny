import { Router } from 'express';
import * as adminController from '../controllers/admin.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  approveApplicationSchema,
  completeReassessmentSchema,
  listMentorsQuerySchema,
  listUsersQuerySchema,
  mentorIdParamsSchema,
  reassignRequestSchema,
  rejectMentorSchema,
  scheduleReassessmentSchema,
  setContestModeSchema,
  topicPrerequisiteSchema,
  updatePassingScoreSchema,
  updateUserStatusSchema,
} from '../validators/admin.validator.js';
import { createAssessmentSchema } from '../validators/assessment.validator.js';

const router = Router();

router.use(requireAuth, requireRole('ADMIN'));

router.get(
  '/mentors',
  validate({ query: listMentorsQuerySchema }),
  adminController.listMentors
);

router.post(
  '/mentors/:id/approve',
  validate({ params: mentorIdParamsSchema }),
  adminController.approveMentor
);

router.post(
  '/mentors/:id/reject',
  validate({ params: mentorIdParamsSchema, body: rejectMentorSchema }),
  adminController.rejectMentor
);

router.put(
  '/settings/contest-mode',
  validate({ body: setContestModeSchema }),
  adminController.setContestMode
);

router.get('/dashboard', adminController.getDashboard);
router.get('/learners', adminController.listLearners);
router.get('/assessments', adminController.listAssessmentResults);
router.get('/users', validate({ query: listUsersQuerySchema }), adminController.listUsers);
router.patch(
  '/users/:id/status',
  validate({ params: mentorIdParamsSchema, body: updateUserStatusSchema }),
  adminController.updateUserStatus
);

router.delete(
  '/users/:id',
  validate({ params: mentorIdParamsSchema }),
  adminController.deleteUser
);

router.patch(
  '/assessments/:id/passing-score',
  validate({ params: mentorIdParamsSchema, body: updatePassingScoreSchema }),
  adminController.updateAssessmentPassingScore
);

router.post(
  '/help-requests/:id/reassign',
  validate({ params: mentorIdParamsSchema, body: reassignRequestSchema }),
  adminController.reassignHelpRequest
);

router.get('/mentor-applications', adminController.listMentorApplications);
router.post(
  '/mentor-applications/:id/approve',
  validate({ params: mentorIdParamsSchema, body: approveApplicationSchema }),
  adminController.approveMentorApplication
);

router.post(
  '/assessments',
  validate({ body: createAssessmentSchema }),
  adminController.createAssessment
);

router.get('/reassessments', adminController.listReassessments);
router.post(
  '/mentors/:id/reassessments',
  validate({ params: mentorIdParamsSchema, body: scheduleReassessmentSchema }),
  adminController.scheduleReassessment
);
router.post(
  '/reassessments/:id/complete',
  validate({ params: mentorIdParamsSchema, body: completeReassessmentSchema }),
  adminController.completeReassessment
);

router.post(
  '/topics/prerequisites',
  validate({ body: topicPrerequisiteSchema }),
  adminController.addTopicPrerequisite
);
router.delete(
  '/topics/prerequisites',
  validate({ body: topicPrerequisiteSchema }),
  adminController.removeTopicPrerequisite
);

router.get('/audit-logs', adminController.listAuditLogs);
router.get(
  '/recordings/:id',
  validate({ params: mentorIdParamsSchema }),
  adminController.getRecording
);

export default router;
