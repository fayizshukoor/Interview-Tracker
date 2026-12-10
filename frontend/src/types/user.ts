export interface User {
    id: string;
    name?: string | null;
    email: string;
}

export interface AuthResponse {
    accessToken: string;
    refreshToken: string;
    user: User;
}
