import bcrypt from 'bcryptjs';
import * as userRepository from './user.repository.js';
import type { User } from '../../types/index.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
}

export function validateEmail(email: string): string {
    const normalized = normalizeEmail(email);
    if (normalized.length > 254 || !EMAIL_PATTERN.test(normalized)) {
        throw new Error('Please enter a valid email address.');
    }
    return normalized;
}

export function validatePassword(password: string): void {
    if (password.length < 8) throw new Error('Password must be at least 8 characters long.');
    if (password.length > 128) throw new Error('Password must be 128 characters or fewer.');
}

export function validateName(name: string): string {
    const trimmed = name.trim();
    if (!trimmed) throw new Error('Name is required.');
    if (trimmed.length > 100) throw new Error('Name must be 100 characters or fewer.');
    return trimmed;
}

export function validateRegistration(name: string, email: string, password: string): { name: string; email: string } {
    const trimmedName = validateName(name);
    const normalizedEmail = validateEmail(email);
    validatePassword(password);
    return { name: trimmedName, email: normalizedEmail };
}

export async function registerUser(name: string, email: string, password: string): Promise<User> {
    const { name: trimmedName, email: trimmedEmail } = validateRegistration(name, email, password);

    const existing = await userRepository.findByEmail(trimmedEmail);
    if (existing) {
        throw new Error('Email is already in use.');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    return userRepository.create(trimmedName, trimmedEmail, passwordHash);
}

export async function authenticateUser(email: string, password: string): Promise<User> {
    const trimmedEmail = validateEmail(email);
    if (!password) throw new Error('Password is required.');

    const passwordHash = await userRepository.getPasswordHashByEmail(trimmedEmail);
    if (!passwordHash) {
        throw new Error('Invalid email or password.');
    }

    const validPassword = await bcrypt.compare(password, passwordHash);
    if (!validPassword) {
        throw new Error('Invalid email or password.');
    }

    const user = await userRepository.findByEmail(trimmedEmail);
    if (!user) {
        throw new Error('Invalid email or password.');
    }

    return user;
}

export async function resetUserPassword(email: string, newPassword: string): Promise<void> {
    const trimmedEmail = validateEmail(email);
    validatePassword(newPassword);
    const user = await userRepository.findByEmail(trimmedEmail);
    if (!user) {
        throw new Error('No account found with that email.');
    }
    const passwordHash = await bcrypt.hash(newPassword, 10);
    await userRepository.updatePassword(user.id, passwordHash);
}

export async function getUserById(id: string): Promise<User | null> {
    return userRepository.findById(id);
}
