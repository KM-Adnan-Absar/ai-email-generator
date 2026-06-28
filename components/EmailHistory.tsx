'use client';

import { useEffect, useState } from 'react';

interface Email {
  _id: string;
  originalEmail: string;
  generatedReply: string;
  modelUsed: string;
  createdAt: string;
}

export default function EmailHistory() {
  const [emails, setEmails] = useState<Email[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchEmails();
  }, []);

  const fetchEmails = async () => {
    try {
      const response = await fetch('/api/emails?limit=10');
      const data = await response.json();
      
      if (response.ok) {
        setEmails(data.emails);
      } else {
        setError(data.error || 'Failed to fetch emails');
      }
    } catch (err) {
      setError('Error loading email history');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="text-gray-500">Loading history...</div>;
  if (error) return <div className="text-red-500">{error}</div>;
  if (emails.length === 0) return <div className="text-gray-500">No emails generated yet</div>;

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">Email Reply History</h2>
      <div className="space-y-3">
        {emails.map((email) => (
          <div key={email._id} className="border rounded-lg p-4 bg-white shadow-sm">
            <div className="flex justify-between text-sm text-gray-500 mb-2">
              <span>Model: {email.modelUsed}</span>
              <span>{new Date(email.createdAt).toLocaleString()}</span>
            </div>
            <div className="mb-2">
              <strong>Original Email:</strong>
              <p className="text-sm text-gray-600 bg-gray-50 p-2 rounded mt-1">
                {email.originalEmail.substring(0, 200)}...
              </p>
            </div>
            <div>
              <strong>Generated Reply:</strong>
              <p className="text-sm text-gray-800 p-2 rounded mt-1">
                {email.generatedReply}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}