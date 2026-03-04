import React, { useState } from 'react';
import UploadPage from './pages/UploadPage';
import DashboardPage from './pages/DashboardPage';

export default function App() {
  const [userEmail, setUserEmail] = useState(null);
  const [profile, setProfile] = useState(null);

  if (userEmail) return <DashboardPage email={userEmail} profile={profile} onBack={() => setUserEmail(null)} />;
  return <UploadPage onSuccess={(email, prof) => { setUserEmail(email); setProfile(prof); }} />;
}
