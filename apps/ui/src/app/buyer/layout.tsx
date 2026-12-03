import cover_auth from "@/src/assest/cover_auth.png";
import Header from "@/src/components/shared/Header";

const Auth = ({ children }: { children: React.ReactNode }) => {
  return (
    <>
      <Header />
      <main className="flex min-h-[calc(100vh-5rem)] w-full items-center justify-center bg-red-primary px-4 py-6 lg:h-[600px] lg:min-h-0 lg:px-0 lg:py-0">
        <div className="relative mx-auto flex min-h-[calc(100vh-8rem)] w-full max-w-[1040px] items-center justify-center lg:h-[600px] lg:min-h-0 lg:justify-end">
          <div
            aria-hidden="true"
            className="absolute inset-0 hidden bg-center bg-no-repeat lg:block"
            style={{
              backgroundImage: `url(${cover_auth.src})`,
              backgroundSize: "1040px 600px",
            }}
          />
          <div className="relative z-10 w-full lg:w-[400px]">{children}</div>
        </div>
      </main>
    </>
  );
};

export default Auth;
