import client from './client';
import type { AuthResponse, User } from '../types/user';

export async function login(email: string, password: string): Promise<AuthResponse> {
    const response = await client.post<AuthResponse>('/auth/login', { email, password });
    return response.data;
}

export async function register(name: string, email: string, password: string, otp: string): Promise<AuthResponse> {
    const response = await client.post<AuthResponse>('/auth/register', { name, email, password, otp });
    return response.data;
}

export async function requestOtp(email: string): Promise<{ otp?: string }> {
    const response = await client.post<{ otp?: string }>('/auth/request-otp', { email });
    return response.data;
}

export async function registerWithOtp(name: string, email: string, password: string, otp: string): Promise<AuthResponse> {
    const response = await client.post<AuthResponse>('/auth/register', { name, email, password, otp });
    return response.data;
}

export async function refresh(refreshToken: string): Promise<AuthResponse> {
    const response = await client.post<AuthResponse>('/auth/refresh', { refreshToken });
    return response.data;
}

export async function logout(refreshToken: string): Promise<void> {
    await client.post('/auth/logout', { refreshToken });
}

export async function forgotPassword(email: string): Promise<{ message: string; otp?: string }> {
    const response = await client.post<{ message: string; otp?: string }>('/auth/forgot-password', { email });
    return response.data;
}

export async function resetPassword(email: string, otp: string, password: string): Promise<{ message: string }> {
    const response = await client.post<{ message: string }>('/auth/reset-password', { email, otp, password });
    return response.data;
}

export async function fetchCurrentUser(): Promise<User> {
    const response = await client.get<User>('/auth/me');
    return response.data;
}
