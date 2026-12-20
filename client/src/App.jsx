import { Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import NotAllowed from "./pages/NotAllowed";
import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import Notifications from "./pages/Notifications";
import ApplicationDetails from "./pages/ApplicationDetails";
import Jobs from "./pages/student/Jobs";
import JobDetails from "./pages/student/JobDetails";
import Saved from "./pages/student/Saved";
import MyApplications from "./pages/student/MyApplications";
import Company from "./pages/employer/Company";
import PostJob from "./pages/employer/PostJob";
import MyJobs from "./pages/employer/MyJobs";
import Applicants from "./pages/employer/Applicants";
import Approvals from "./pages/coordinator/Approvals";
import Profile from "./pages/student/Profile";
import Offers from "./pages/student/Offers";
import Interviews from "./pages/Interviews";
import Internships from "./pages/internships/Internships";
import InternshipDetails from "./pages/internships/InternshipDetails";
import Users from "./pages/admin/Users";
import AuditLog from "./pages/admin/AuditLog";
import Stats from "./pages/analytics/Stats";
import Funnel from "./pages/analytics/Funnel";
import Reports from "./pages/analytics/Reports";
import Mock from "./pages/mock/Mock";
import { useEffect, useState } from "react";
import Loader from "./components/Loader";
import NotFound from "./pages/NotFound";
import Home from "./pages/Home";

const only = (roles, page) => <ProtectedRoute roles={roles}>{page}</ProtectedRoute>;

function App() {
  const [splash, setSplash] = useState(() => !sessionStorage.getItem("splashDone"));

  useEffect(() => {
    if (!splash) return;
    const timer = setTimeout(() => {
      sessionStorage.setItem("splashDone", "1");
      setSplash(false);
    }, 1000);
    return () => clearTimeout(timer);
  }, [splash]);

  if (splash) return <Loader full text="Welcome to CareerBridge" />;

  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/not-allowed" element={<NotAllowed />} />
      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/applications/:id" element={<ApplicationDetails />} />

        <Route path="/jobs" element={only(["student"], <Jobs />)} />
        <Route path="/jobs/new" element={only(["employer"], <PostJob />)} />
        <Route path="/jobs/:id" element={only(["student"], <JobDetails />)} />
        <Route path="/saved" element={only(["student"], <Saved />)} />
        <Route path="/applications" element={only(["student"], <MyApplications />)} />

        <Route path="/company" element={only(["employer"], <Company />)} />
        <Route path="/my-jobs" element={only(["employer"], <MyJobs />)} />
        <Route path="/my-jobs/:id/applicants" element={only(["employer"], <Applicants />)} />

        <Route path="/approvals" element={only(["coordinator", "admin"], <Approvals />)} />

        <Route path="/profile" element={only(["student"], <Profile />)} />
        <Route path="/offers" element={only(["student"], <Offers />)} />
        <Route path="/interviews" element={only(["student", "employer"], <Interviews />)} />
        <Route path="/internships" element={<Internships />} />
        <Route path="/internships/:id" element={<InternshipDetails />} />

        <Route path="/users" element={only(["admin"], <Users />)} />
        <Route path="/audit" element={only(["admin"], <AuditLog />)} />
        <Route path="/stats" element={only(["coordinator", "admin"], <Stats />)} />
        <Route path="/funnel" element={only(["employer", "coordinator", "admin"], <Funnel />)} />
        <Route path="/reports" element={only(["employer", "coordinator", "admin"], <Reports />)} />
        <Route path="/mock" element={only(["student"], <Mock />)} />
        {/* more pages are added here in the next batches */}
      </Route>
        <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default App;