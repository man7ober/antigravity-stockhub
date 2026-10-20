import jwt from 'jsonwebtoken';

const getSecret = () => process.env.JWT_SECRET || 'supersecretjwtkey123';

export const signToken = (payload: object, expiresIn: string = '1d'): string => {
  return jwt.sign(payload, getSecret(), { expiresIn } as any);
};

export const verifyToken = (token: string): any => {
  try {
    return jwt.verify(token, getSecret());
  } catch (error) {
    return null;
  }
};
