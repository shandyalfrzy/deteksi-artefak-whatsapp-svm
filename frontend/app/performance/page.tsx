import Workspace from "../workspace";
import ResearchPlots from "../research-plots";
export default function Page() {
  return (
    <>
      <Workspace view="performance" />
      <ResearchPlots />
    </>
  );
}
