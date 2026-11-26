const express = require('express');
const { requireAuth } = require('../middleware/auth');
const gemini = require('../services/geminiService');

const router = express.Router();

router.use(requireAuth);

function handle(fn) {
  return async (req, res) => {
    try {
      const result = await fn(req.body);
      res.json(result);
    } catch (err) {
      console.error('AI route error:', err.message);
      res.status(500).json({ error: err.message || 'AI request failed.' });
    }
  };
}

router.post('/roadmap', handle((body) => gemini.generateRoadmap(body.userData)));
router.post('/tutor', handle((body) => gemini.getTutorResponse(body.subject, body.concept, body.mode)));
router.post('/careers', handle((body) => gemini.discoverCareers(body.answers)));
router.post('/analyze-resume', handle((body) => gemini.analyzeResume(body.resumeText, body.targetRole, body.jobDescription)));
router.post('/market-insights', handle(() => gemini.getMarketInsights()));
router.post('/study-plan', handle((body) => gemini.generateStudyPlan(body)));
router.post('/skill-gap', handle((body) => gemini.getSkillGapAnalysis(body.currentSkills, body.targetRole)));
router.post('/video-quiz', handle((body) => gemini.generateVideoAssessment(body.videoTitle, body.videoContent, body.numQuestions)));
router.post('/interview-question', handle((body) => gemini.generateInterviewQuestion(body.mode, body.targetRole, body.courseOfStudy, body.previousQuestions)));
router.post('/analyze-interview', handle((body) => gemini.analyzeInterview(body.transcript, body.mode, body.question, body.targetRole)));
router.post('/execute-code', handle((body) => gemini.executeCode(body.code, body.language)));
router.post('/debug-code', handle((body) => gemini.debugCode(body.code, body.language)));

module.exports = router;
