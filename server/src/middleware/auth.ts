import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

interface AuthRequest extends Request {
    user?: any;
}

export const authenticateToken = (req: AuthRequest, res: Response, next: NextFunction) => {
    const authHeader = req.headers['authorization'];
    const [scheme, token, ...extra] = (authHeader || '').split(' ');

    if (scheme !== 'Bearer' || !token || extra.length) {
        return res.status(401).json({ error: 'Access denied' });
    }

    try {
        const verified = jwt.verify(token, process.env.JWT_SECRET as string);
        if (typeof verified !== 'object' || typeof verified.id !== 'string') {
            return res.status(403).json({ error: 'Invalid token' });
        }
        req.user = verified;
        next();
    } catch (err) {
        res.status(403).json({ error: 'Invalid token' });
    }
};
