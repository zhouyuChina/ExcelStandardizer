// client/src/App.jsx

import HomePage from "./pages/HomePage.jsx";

function App() {
  // const [currentPage, setCurrentPage] = useState("home");

  const renderPage = () => <HomePage />;

  return (
    <div className="h-screen flex flex-col bg-gradient-to-br from-slate-50 to-blue-50">
      {/* 主内容区域 */}
      <main className="flex-1 overflow-auto">
        {renderPage()}
      </main>
    </div>
  );
}

export default App;