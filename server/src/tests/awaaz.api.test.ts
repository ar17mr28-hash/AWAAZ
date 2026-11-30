import { describe, expect, it, beforeAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { prisma } from '../lib/prisma.js';
import { LocalDemoAIProvider } from '../providers/ai/localDemoAiProvider.js';

const app = createApp();

describe('AWAAZ Backend Integration & AI/Speech Tests', () => {
  let citizenToken = '';
  let adminToken = '';
  let createdComplaintCode = '';

  beforeAll(async () => {
    const deptCount = await prisma.department.count();
    expect(deptCount).toBeGreaterThanOrEqual(5);
  });

  describe('Authentication & Guest Demo Mode', () => {
    it('logs in seeded citizen and returns profile via /api/auth/me', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'citizen@awaaz.demo', password: 'Citizen@123' });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeTruthy();
      expect(res.body.user.role).toBe('CITIZEN');
      citizenToken = res.body.token;

      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${citizenToken}`);
      expect(meRes.status).toBe(200);
      expect(meRes.body.user.email).toBe('citizen@awaaz.demo');
    });

    it('creates a guest demo session', async () => {
      const res = await request(app)
        .post('/api/auth/guest')
        .send({ preferredLang: 'mr', city: 'Pune' });

      expect(res.status).toBe(201);
      expect(res.body.user.isGuest).toBe(true);
      expect(res.body.user.role).toBe('CITIZEN');
    });

    it('rejects invalid registration payload with Zod 400', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'A', email: 'not-an-email', password: '123' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Validation failed');
    });
  });

  describe('AI Fallback & Multilingual Classification', () => {
    it('classifies English garbage complaint accurately with LocalDemoAIProvider', async () => {
      const provider = new LocalDemoAIProvider();
      const result = await provider.analyzeComplaint({
        transcript:
          'There has been garbage accumulating outside our society for five days. Nobody has collected it.',
        language: 'en',
        city: 'Pune',
        locality: 'Kothrud',
      });

      expect(result.category).toBe('SANITATION');
      expect(result.priority).toBe('HIGH');
      expect(result.analysisSource).toBe('LOCAL_DEMO_ENGINE');
      expect(result.issueDuration).toContain('five days');
    });

    it('classifies Marathi and Hindi inputs and keeps safety separate from sentiment', async () => {
      const provider = new LocalDemoAIProvider();

      const marathiRes = await provider.analyzeComplaint({
        transcript: 'आमच्या सोसायटीबाहेर पाच दिवसांपासून कचरा साचला आहे.',
        language: 'mr',
        locality: 'Kothrud',
      });
      expect(marathiRes.category).toBe('SANITATION');

      const hindiCritical = await provider.analyzeComplaint({
        transcript: 'दादर स्टेशन के पास खुले बिजली के तार से करंट और स्पार्किंग हो रही है।',
        language: 'hi',
        locality: 'Dadar',
      });
      expect(hindiCritical.category).toBe('ELECTRICITY');
      expect(hindiCritical.priority).toBe('CRITICAL');
      expect(hindiCritical.severity).toBe(5);
    });

    it('analyzes complaint via /api/complaints/analyze endpoint', async () => {
      const res = await request(app)
        .post('/api/complaints/analyze')
        .set('Authorization', `Bearer ${citizenToken}`)
        .send({
          transcript: 'Water pipeline burst on JP Road causing heavy leakage since morning.',
          language: 'en',
          city: 'Mumbai',
          locality: 'Andheri West',
        });

      expect(res.status).toBe(200);
      expect(res.body.analysis.category).toBe('WATER');
      expect(res.body.analysis.priority).toBe('CRITICAL');
    });
  });

  describe('Speech Provider Architecture & Scaffold', () => {
    it('lists browser, mock, and wispr scaffold providers', async () => {
      const res = await request(app).get('/api/speech/providers');
      expect(res.status).toBe(200);
      const ids = res.body.providers.map((p: { id: string }) => p.id);
      expect(ids).toEqual(['browser', 'mock', 'wispr']);
    });

    it('requires auth for /api/speech/transcribe and handles mock + 501 wispr scaffold', async () => {
      const unauthRes = await request(app)
        .post('/api/speech/transcribe')
        .send({ provider: 'mock', language: 'mr-IN' });
      expect(unauthRes.status).toBe(401);

      const mockRes = await request(app)
        .post('/api/speech/transcribe')
        .set('Authorization', `Bearer ${citizenToken}`)
        .send({ provider: 'mock', language: 'mr-IN' });
      expect(mockRes.status).toBe(200);
      expect(mockRes.body.isDemoFallback).toBe(true);
      expect(mockRes.body.transcript.length).toBeGreaterThan(10);

      const wisprRes = await request(app)
        .post('/api/speech/transcribe')
        .set('Authorization', `Bearer ${citizenToken}`)
        .send({ provider: 'wispr', language: 'en-IN' });
      expect(wisprRes.status).toBe(501);
    });
  });

  describe('Complaint Creation, Duplicate Guard, RBAC, Admin Assignment & Timeline Sync', () => {
    it('returns 400 on malformed multipart payload JSON and 409 on rapid duplicate submit', async () => {
      const malformedRes = await request(app)
        .post('/api/complaints')
        .set('Authorization', `Bearer ${citizenToken}`)
        .field('payload', '{invalid-json');
      expect(malformedRes.status).toBe(400);

      const badRes = await request(app)
        .post('/api/complaints')
        .set('Authorization', `Bearer ${citizenToken}`)
        .send({ title: 'Bad' });
      expect(badRes.status).toBe(400);

      const payload = {
        title: 'Automated test: Garbage pile outside Kothrud Gate',
        description: 'Garbage has accumulated outside our society for five days without pickup.',
        originalTranscript:
          'There has been garbage accumulating outside our society for five days.',
        language: 'en',
        category: 'SANITATION',
        subcategory: 'Garbage collection',
        suggestedDepartment: 'Municipal Sanitation Department',
        priority: 'HIGH',
        priorityReason: '5-day accumulation in residential zone.',
        severity: 4,
        sentiment: 'FRUSTRATED',
        issueDuration: '5 days',
        missingInformation: [],
        aiConfidence: 0.9,
        aiSource: 'LOCAL_DEMO_ENGINE',
        address: 'Paud Road Test Society',
        city: 'Pune',
        locality: 'Kothrud',
      };

      const res = await request(app)
        .post('/api/complaints')
        .set('Authorization', `Bearer ${citizenToken}`)
        .send(payload);

      expect(res.status).toBe(201);
      expect(res.body.complaint.complaintCode).toMatch(/^AWZ-\d{4}-\d{6}$/);
      expect(res.body.notice).toContain('Not an official government submission');
      createdComplaintCode = res.body.complaint.complaintCode;

      // Rapid duplicate submission guard
      const dupRes = await request(app)
        .post('/api/complaints')
        .set('Authorization', `Bearer ${citizenToken}`)
        .send(payload);
      expect(dupRes.status).toBe(409);
    });

    it('allows citizen to edit open complaint and masks email on other citizens seeded demo records', async () => {
      const editRes = await request(app)
        .patch(`/api/complaints/${createdComplaintCode}`)
        .set('Authorization', `Bearer ${citizenToken}`)
        .send({ landmark: 'Near Test Metro Gate' });
      expect(editRes.status).toBe(200);
      expect(editRes.body.complaint.landmark).toBe('Near Test Metro Gate');

      // Seeded complaint owned by priya@awaaz.demo viewed by citizen@awaaz.demo
      const seededOther = await request(app)
        .get('/api/complaints/AWZ-2026-000107')
        .set('Authorization', `Bearer ${citizenToken}`);
      expect(seededOther.status).toBe(200);
      expect(seededOther.body.complaint.citizen.email).toBe('demo-citizen@awaaz.demo');
    });

    it('blocks citizen from accessing /api/admin endpoints (RBAC 403) and scopes department officer', async () => {
      const res = await request(app)
        .get('/api/admin/dashboard')
        .set('Authorization', `Bearer ${citizenToken}`);
      expect(res.status).toBe(403);

      const officerLogin = await request(app)
        .post('/api/auth/login')
        .send({ email: 'officer@awaaz.demo', password: 'Officer@123' });
      expect(officerLogin.status).toBe(200);

      // Officer belongs to Sanitation; attempting to update a Water complaint (AWZ-2026-000107) must be 403
      const crossDeptRes = await request(app)
        .patch('/api/admin/complaints/AWZ-2026-000107/status')
        .set('Authorization', `Bearer ${officerLogin.body.token}`)
        .send({ status: 'IN_PROGRESS', comment: 'Trying cross-dept update' });
      expect(crossDeptRes.status).toBe(403);
    });

    it('allows admin to assign department, update status, and citizen sees updated timeline', async () => {
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({ email: 'admin@awaaz.demo', password: 'Admin@123' });
      expect(loginRes.status).toBe(200);
      adminToken = loginRes.body.token;

      const deptRes = await request(app)
        .get('/api/admin/departments')
        .set('Authorization', `Bearer ${adminToken}`);
      const sanitationDept = deptRes.body.departments.find(
        (d: { code: string }) => d.code === 'DEPT-SAN'
      );
      expect(sanitationDept).toBeTruthy();

      const assignRes = await request(app)
        .patch(`/api/admin/complaints/${createdComplaintCode}/assign`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          departmentId: sanitationDept.id,
          comment: 'Assigned to Ward 12 sanitation loader team.',
        });
      expect(assignRes.status).toBe(200);
      expect(assignRes.body.complaint.status).toBe('ASSIGNED');

      const statusRes = await request(app)
        .patch(`/api/admin/complaints/${createdComplaintCode}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          status: 'IN_PROGRESS',
          comment: 'Sanitation truck dispatched to Kothrud Gate.',
        });
      expect(statusRes.status).toBe(200);
      expect(statusRes.body.complaint.status).toBe('IN_PROGRESS');

      // Citizen verifies updated timeline
      const citizenView = await request(app)
        .get(`/api/complaints/${createdComplaintCode}`)
        .set('Authorization', `Bearer ${citizenToken}`);
      expect(citizenView.status).toBe(200);
      expect(citizenView.body.complaint.status).toBe('IN_PROGRESS');
      const messages = citizenView.body.complaint.timeline.map(
        (t: { message: string }) => t.message
      );
      expect(messages).toContain('Sanitation truck dispatched to Kothrud Gate.');

      // Cleanup test-created complaint and its audit logs so demo DB stays clean
      const deleted = await prisma.complaint.delete({
        where: { complaintCode: createdComplaintCode },
      });
      await prisma.auditLog.deleteMany({ where: { entityId: deleted.id } });
    });
  });
});
