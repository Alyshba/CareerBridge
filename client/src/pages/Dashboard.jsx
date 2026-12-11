import { useAuth } from "../context/AuthContext";

const Dashboard = () => {
  const { user, logout } = useAuth();

  return (
    <div style={{ padding: 24 }}>
      <h1>Dashboard</h1>
      <p>Welcome, {user.full_name} ({user.role})</p>
      <button onClick={logout}>Log out</button>
    </div>
  );
};

export default Dashboard;