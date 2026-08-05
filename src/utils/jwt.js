import jwt from "jsonwebtoken";

export const signCustomerToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "24h",
  });
};

export const verifyCustomerToken = (token) => {
  return jwt.verify(token, process.env.JWT_SECRET);
};

// payload includes { id, email, role, sessionId } — sessionId lets /admin/logout
// know exactly which admin_login_activity row to close out.
export const signAdminToken = (payload) => {
  return jwt.sign(payload, process.env.ADMIN_JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "24h",
  });
};

export const verifyAdminToken = (token) => {
  return jwt.verify(token, process.env.ADMIN_JWT_SECRET);
};
