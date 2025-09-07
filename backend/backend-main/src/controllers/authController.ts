import type { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt, { SignOptions } from "jsonwebtoken";
import { PrismaClient } from "@prisma/client";
import { createAuditLog } from "../utils/auditLogger";

const prisma = new PrismaClient();

export const authController = {
  // Register new user
  async register(req: Request, res: Response) {
    try {
      const { username, email, name, password, role = "STAFF" } = req.body;

      const existingUser = await prisma.user.findFirst({
        where: { OR: [{ username }, { email: email || undefined }] },
      });

      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: "User with this username or email already exists",
        });
      }

      const hashedPassword = await bcrypt.hash(password, 12);

      const user = await prisma.user.create({
        data: {
          username,
          email,
          name,
          password: hashedPassword,
          role: role.toUpperCase() as any,
        },
        select: {
          id: true,
          username: true,
          email: true,
          name: true,
          role: true,
          isActive: true,
          createdAt: true,
        },
      });

      await createAuditLog({
        userId: user.id,
        action: "USER_REGISTERED",
        details: { username: user.username, role: user.role },
        ipAddress: req.ip,
        userAgent: req.get("User-Agent"),
      });

      return res.status(201).json({
        success: true,
        message: "User registered successfully",
        data: { user },
      });
    } catch (error) {
      console.error("Registration error:", error);
      return res.status(500).json({
        success: false,
        message: "Registration failed",
        error: process.env.NODE_ENV === "development" ? error : undefined,
      });
    }
  },

  // Login user
  async login(req: Request, res: Response) {
    try {
      const { username, password } = req.body;

      const user = await prisma.user.findUnique({ where: { username } });

      if (!user || !user.isActive) {
        return res.status(401).json({ success: false, message: "Invalid credentials" });
      }

      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        return res.status(401).json({ success: false, message: "Invalid credentials" });
      }

      // The fix is here: we use a type assertion to tell TypeScript that
      // the string value is in the correct format for expiresIn.
      const expiresIn = (process.env.JWT_EXPIRES_IN || "7d") as SignOptions['expiresIn'];
      const options: SignOptions = { expiresIn };

      const token = jwt.sign(
        { userId: user.id, username: user.username, role: user.role },
        process.env.JWT_SECRET || "defaultsecret",
        options
      );

      await createAuditLog({
        userId: user.id,
        action: "USER_LOGIN",
        details: { username: user.username, loginTime: new Date() },
        ipAddress: req.ip,
        userAgent: req.get("User-Agent"),
      });

      const { password: _, ...userWithoutPassword } = user;
      return res.json({ success: true, message: "Login successful", data: { user: userWithoutPassword, token } });
    } catch (error) {
      console.error("Login error:", error);
      return res.status(500).json({
        success: false,
        message: "Login failed",
        error: process.env.NODE_ENV === "development" ? error : undefined,
      });
    }
  },

  // Get profile
  async getProfile(req: Request, res: Response) {
    try {
      const userId = (req as any).user.userId;
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, username: true, email: true, name: true, role: true, isActive: true, createdAt: true, updatedAt: true },
      });

      if (!user) return res.status(404).json({ success: false, message: "User not found" });

      return res.json({ success: true, data: { user } });
    } catch (error) {
      console.error("Get profile error:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to get profile",
        error: process.env.NODE_ENV === "development" ? error : undefined,
      });
    }
  },

  // Update profile
  async updateProfile(req: Request, res: Response) {
    try {
      const userId = (req as any).user.userId;
      const { name, email } = req.body;

      const user = await prisma.user.update({
        where: { id: userId },
        data: { name, email },
        select: { id: true, username: true, email: true, name: true, role: true, isActive: true, createdAt: true, updatedAt: true },
      });

      await createAuditLog({
        userId: user.id,
        action: "PROFILE_UPDATED",
        details: { updatedFields: { name, email } },
        ipAddress: req.ip,
        userAgent: req.get("User-Agent"),
      });

      return res.json({ success: true, message: "Profile updated successfully", data: { user } });
    } catch (error) {
      console.error("Update profile error:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to update profile",
        error: process.env.NODE_ENV === "development" ? error : undefined,
      });
    }
  },

  // Change password
  async changePassword(req: Request, res: Response) {
    try {
      const userId = (req as any).user.userId;
      const { currentPassword, newPassword } = req.body;

      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (!user) return res.status(404).json({ success: false, message: "User not found" });

      const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
      if (!isCurrentPasswordValid) return res.status(400).json({ success: false, message: "Current password is incorrect" });

      const hashedNewPassword = await bcrypt.hash(newPassword, 12);
      await prisma.user.update({ where: { id: userId }, data: { password: hashedNewPassword } });

      await createAuditLog({
        userId: user.id,
        action: "PASSWORD_CHANGED",
        details: { changedAt: new Date() },
        ipAddress: req.ip,
        userAgent: req.get("User-Agent"),
      });

      return res.json({ success: true, message: "Password changed successfully" });
    } catch (error) {
      console.error("Change password error:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to change password",
        error: process.env.NODE_ENV === "development" ? error : undefined,
      });
    }
  },

  // Logout
  async logout(req: Request, res: Response) {
    try {
      const userId = (req as any).user.userId;

      await createAuditLog({
        userId,
        action: "USER_LOGOUT",
        details: { logoutTime: new Date() },
        ipAddress: req.ip,
        userAgent: req.get("User-Agent"),
      });

      return res.json({ success: true, message: "Logged out successfully" });
    } catch (error) {
      console.error("Logout error:", error);
      return res.status(500).json({
        success: false,
        message: "Logout failed",
        error: process.env.NODE_ENV === "development" ? error : undefined,
      });
    }
  },
};
