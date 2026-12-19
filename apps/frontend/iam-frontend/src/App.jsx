
import { useState } from 'react';
import Layout from './components/Layout';
import CreateInvite from './pages/CreateInvite/CreateInvite';
import Authentication from './pages/Authentication/Authentication';
import Sessions from './pages/Sessions/Sessions';
import Audit from './pages/Audit/Audit';
import Dashboard from './pages/Dashboard/Dashboard';
import IdentityDirectory from './pages/IdentityDirectory/IdentityDirectory';
import IdentityDetails from './pages/IdentityDetails/IdentityDetails';
import Applications from './pages/Applications/Applications';
export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedIdentity, setSelectedIdentity] = useState(null);
  return (
    <Layout activeTab={activeTab} setActiveTab={setActiveTab}>
      {activeTab === 'create' && <CreateInvite setActiveTab={setActiveTab} />}
      {activeTab === 'auth' && <Authentication />}
      {activeTab === 'sessions' && <Sessions />}
      {activeTab === 'audit' && <Audit />}
      {activeTab === 'applications' && <Applications />}
      {activeTab === 'dashboard' && <Dashboard setActiveTab={setActiveTab} />}
      {activeTab === 'directory' && (
        <IdentityDirectory
          setActiveTab={setActiveTab}
          setSelectedIdentity={setSelectedIdentity}
        />
      )}
      {activeTab === 'details' && (
        <IdentityDetails
          identity={selectedIdentity}
          setActiveTab={setActiveTab}
        />
      )}
    </Layout>
  );
}
