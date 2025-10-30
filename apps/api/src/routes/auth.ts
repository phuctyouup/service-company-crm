import { Router } from 'express';

const router = Router();

router.post('/login', (req, res) => {
  // TODO: Implement actual login logic later
  res.json({ message: 'login route placeholder' });
});

export default router;
