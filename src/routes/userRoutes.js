import express from "express";
import validateUser from "../middlewares/inputValidator.js";
import {} from "../controllers/userController.js";
import {
  createUser,
  loginUser,
  logoutUser,
  verifyUser,
  forgotPasswordQuery
} from "../controllers/authController.js";
import { getAllUsers, blockSelectedUsers,  unblockSelectedUsers, deleteSelectedUsers} from "../controllers/userController.js";
import requireActiveUser from "../middlewares/authUserMiddleware.js";

const router = express.Router();

router.post("/register", validateUser, createUser);
router.post("/login", loginUser);
router.post("/logout", logoutUser);
router.get('/verify/:id', verifyUser);
router.post("/forgot-password", forgotPasswordQuery);

router.get("/", requireActiveUser, getAllUsers);
router.patch('/block', blockSelectedUsers)
router.patch("/unblock", unblockSelectedUsers)
router.delete("/", deleteSelectedUsers)

export default router;
