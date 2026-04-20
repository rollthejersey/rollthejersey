import { DotLottieReact } from "@lottiefiles/dotlottie-react";

const PageLoadingOverlay = () => {
  return (
    <div className="fixed inset-0 z-[9998] flex items-center justify-center bg-background/40 backdrop-blur-md pointer-events-none animate-in fade-in duration-150">
      <div className="h-32 w-32">
        <DotLottieReact
          src="https://lottie.host/1de4ae30-ec62-42bd-ad29-b2b3628b6f49/gf6zCcuvTE.lottie"
          loop
          autoplay
        />
      </div>
    </div>
  );
};

export default PageLoadingOverlay;
