import Appbar from "./components/Appbar";
import Balance from "./components/Balance";
import ShowMetadata from "./components/Metadata";
import Transfer from "./components/Transfer";

export default function Home() {
  return (
    <div>
      <Appbar />
      <Balance />
      <Transfer />
      <ShowMetadata />
    </div>
  );
}
