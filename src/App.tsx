import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';

import Layout from './components/Layout';
import CollegeHubPage from './pages/CollegeHubPage';
import CollegesPage from './pages/CollegesPage';
import ComposePage from './pages/ComposePage';
import ConnectionsPage from './pages/ConnectionsPage';
import FeedPage from './pages/FeedPage';
import InboxPage from './pages/InboxPage';
import MajorsPage from './pages/MajorsPage';
import MentorProfilePage from './pages/MentorProfilePage';
import PersonProfilePage from './pages/PersonProfilePage';
import SearchPage from './pages/SearchPage';
import AuthPage from './pages/AuthPage';
import OwnProfilePage, { RoleChangePage } from './pages/OwnProfilePage';
import UniversityJoinedPage from './pages/UniversityJoinedPage';
import { loadAuthSession } from './authService';
import { useApp } from './store';
import { useCatalog } from './catalogStore';
import { useI18n } from './i18n';
import AdmissionResultsPage from './pages/AdmissionResultsPage';
import NotificationsPage from './pages/NotificationsPage';
import MentorsPage from './pages/MentorsPage';
import SubscriptionPage from './pages/SubscriptionPage';
import CheckoutPage from './pages/CheckoutPage';
import EventsPage from './pages/EventsPage';
import SavedPostsPage from './pages/SavedPostsPage';

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
      return;
    }
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [pathname, hash]);
  return null;
}

export default function App() {
  const setSignedIn = useApp((s) => s.setSignedIn);
  const signedIn = useApp((s) => s.signedIn);
  // Re-mount pages when the language changes so every translated string is read again.
  const culture = useI18n((s) => s.culture);
  const resourcesLoaded = useI18n((s) => s.loaded);

  useEffect(() => {
    void useI18n.getState().init();
    void useCatalog.getState().load();
    void useApp.getState().loadFeed();
  }, []);

  // Times like "5m ago" are formatted when data loads, so reload it in the new language.
  useEffect(() => {
    if (!resourcesLoaded) return;
    void useApp.getState().loadFeed();
    void useApp.getState().loadConversations();
  }, [culture, resourcesLoaded]);

  // New messages arrive through polling until the API gets a push channel.
  useEffect(() => {
    if (!signedIn) return;
    const timer = window.setInterval(() => void useApp.getState().loadConversations(), 15000);
    return () => window.clearInterval(timer);
  }, [signedIn]);

  useEffect(() => {
    let active = true;
    loadAuthSession()
      .then((user) => {
        if (!active) return;
        if (user) useApp.getState().setAuthenticatedUser(user);
        else setSignedIn(false);
      })
      .catch(() => { if (active) setSignedIn(false); });
    return () => { active = false; };
  }, [setSignedIn]);

  return (
    <>
      <ScrollToTop />
      <Routes key={`${culture}-${resourcesLoaded}`}>
        <Route path="auth" element={<AuthPage />} />
        <Route path="subscription" element={<SubscriptionPage />} />
        <Route path="checkout" element={<CheckoutPage />} />
        <Route element={<Layout />}>
          <Route index element={<FeedPage />} />
          <Route path="colleges" element={<CollegesPage />} />
          <Route path="admission-results" element={<AdmissionResultsPage />} />
          <Route path="colleges/:collegeId" element={<CollegeHubPage />} />
          <Route path="colleges/:collegeId/majors" element={<MajorsPage />} />
          <Route path="colleges/:collegeId/majors/:majorId" element={<MajorsPage />} />
          <Route path="connections" element={<ConnectionsPage />} />
          <Route path="mentors/:mentorId" element={<MentorProfilePage />} />
          <Route path="people/:personId" element={<PersonProfilePage />} />
          <Route path="profile" element={<OwnProfilePage />} />
          <Route path="saved-posts" element={<SavedPostsPage />} />
          <Route path="change-role" element={<RoleChangePage />} />
          <Route path="profile/university-joined" element={<UniversityJoinedPage />} />
          <Route path="inbox" element={<InboxPage />} />
          <Route path="inbox/:conversationId" element={<InboxPage />} />
          <Route path="compose" element={<ComposePage />} />
          <Route path="search" element={<SearchPage />} />
          <Route path="events" element={<EventsPage />} />
          <Route path="events/:eventId" element={<EventsPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="mentors" element={<MentorsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </>
  );
}
