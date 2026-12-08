export const permission = (requiredPermission) => {
  return (req, res, next) => {

    const userPermissions = req.user?.permissions || [];

    if (!userPermissions.includes(requiredPermission)) {
      return res.status(403).json({ message: "Forbidden: Insufficient permission" });
    }

    next();
  };
};