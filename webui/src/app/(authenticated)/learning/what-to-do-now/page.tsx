import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { WhatToDoNowPage } from "@/features/learning/what-to-do-now/components/WhatToDoNowPage";

export default function WhatToDoNowRoutePage() {
  return (
    <>
      <SetPageTitle title="What To Do Now" />
      <WhatToDoNowPage />
    </>
  );
}
