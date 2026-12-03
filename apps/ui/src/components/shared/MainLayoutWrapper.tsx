import Header from "@/src/components/shared/Header";
import React from "react";

const MainLayoutWrapper = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="bg-gray-blackground">
      <Header />
      <main className="mx-auto h-screen-minus-header max-w-screen-xl px-3 pt-header sm:px-6 lg:px-12">
        {children}
      </main>
    </div>
  );
};

export default MainLayoutWrapper;
