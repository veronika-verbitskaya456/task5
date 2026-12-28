import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "node:path";
import errorHandler from "./middlewares/errorHandler.js";
import { fileURLToPath } from "node:url";
import userRoutes from "./routes/userRoutes.js";
import session from "express-session";
import authChecking from "./middlewares/authUserMiddleware.js";

dotenv.config();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = process.env.PORT || 8000;

app.set("trust proxy", 1);
app.use(express.json());
app.use(cors());
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 24 * 60 * 60 * 1000,
    },
  }),
);

app.use(authChecking);

app.use(express.static(path.join(__dirname, "../public")));
app.use(
  "/vendor/bootstrap",
  express.static(path.join(__dirname, "../node_modules/bootstrap/dist")),
);
app.use(
  "/vendor/bootstrap-icons",
  express.static(path.join(__dirname, "../node_modules/bootstrap-icons/font")),
);
app.use(express.static(path.join(__dirname, "../public")));

app.use("/api/users", userRoutes);
app.use(errorHandler);

app.listen(port, () => {
  console.log(`Server is starting: http://localhost:${port}`);
});

export default app;
