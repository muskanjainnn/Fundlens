import React from 'react';
import { Layout } from './components/Layout';
import { FundLensProvider, useFundLens } from './context/FundLensContext';
import { BuddyPage } from './pages/BuddyPage';
import { CompareFundsPage } from './pages/CompareFundsPage';
import { FindMyFundPage } from './pages/FindMyFundPage';
import { FundExplorerPage } from './pages/FundExplorerPage';
import { HomePage } from './pages/HomePage';
import { InvestmentReportPage } from './pages/InvestmentReportPage';
import { MethodologyPage } from './pages/MethodologyPage';
import { PerformanceAnalyticsPage } from './pages/PerformanceAnalyticsPage';
import { SipCalculatorPage } from './pages/SipCalculatorPage';

const PageRouter: React.FC = () => {
  const { activePage } = useFundLens();

  switch (activePage) {
    case 'home':
      return <HomePage />;
    case 'explorer':
      return <FundExplorerPage />;
    case 'compare':
      return <CompareFundsPage />;
    case 'finder':
      return <FindMyFundPage />;
    case 'report':
      return <InvestmentReportPage />;
    case 'analytics':
      return <PerformanceAnalyticsPage />;
    case 'sip':
      return <SipCalculatorPage />;
    case 'buddy':
      return <BuddyPage />;
    case 'learn':
      return <MethodologyPage />;
    default:
      return <HomePage />;
  }
};

export default function App() {
  return (
    <FundLensProvider>
      <Layout>
        <PageRouter />
      </Layout>
    </FundLensProvider>
  );
}
