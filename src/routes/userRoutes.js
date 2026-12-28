import express from "express";
import validateUser from "../middlewares/inputValidator.js";
import {} from "../controllers/userController.js";
import {
  createUser,
  loginUser,
  logoutUser,
} from "../controllers/authController.js";
import { getAllUsers } from "../controllers/userController.js";
import requireActiveUser from "../middlewares/authUserMiddleware.js";
import {
  registerInAuth0,
  loginAuth0,
  sendPassResetAuth0,
  deleteUsersAuth0,
} from "../services/auth0Service.js";

const router = express.Router();

router.post("/register", validateUser, createUser);
router.post("/login", loginUser);
router.post("/logout", logoutUser);
// router.get('/verify/:id', verifyUser);

router.get("/", requireActiveUser, getAllUsers);
// router.get('/user', getUser);
// router.patch('/block', requireActiveUser, blockSelectedUsers)
// router.patch("/unblock", requireActiveUser, unblockSelectedUsers)
// router.delete("/", requireActiveUser, deleteSelectedUsers)

export default router;
