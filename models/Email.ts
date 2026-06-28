import { ObjectId } from 'mongodb';

export interface Email {
  _id?: ObjectId;
  originalEmail: string;
  generatedReply: string;
  modelUsed: string;
  createdAt: Date;
  userId?: string; // Optional: for user tracking
}

export interface EmailInput {
  originalEmail: string;
  generatedReply: string;
  modelUsed: string;
  createdAt?: Date;
  userId?: string;
}