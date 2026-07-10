import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, Router as WouterRouter } from 'wouter';

import Home from '@/pages/home';
import Search from '@/pages/search';
import AddListing from '@/pages/add';
import Favorites from '@/pages/favorites';
import Profile from '@/pages/profile';
import Login from '@/pages/login';
import Signup from '@/pages/signup';
import ListingDetail from '@/pages/listing-detail';
import Inbox from '@/pages/inbox';
import Conversation from '@/pages/conversation';

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/search" component={Search} />
      <Route path="/add" component={AddListing} />
      <Route path="/favorites" component={Favorites} />
      <Route path="/inbox" component={Inbox} />
      <Route path="/inbox/:userId" component={Conversation} />
      <Route path="/profile" component={Profile} />
      <Route path="/login" component={Login} />
      <Route path="/signup" component={Signup} />
      <Route path="/listings/:id" component={ListingDetail} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
