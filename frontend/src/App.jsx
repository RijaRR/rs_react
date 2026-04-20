import { FormWizard } from "./components/FormWizard";
import { getFormDefinition } from "./services/formDefinition";

const formDefinition = getFormDefinition();

export default function App() {
  return <FormWizard definition={formDefinition} />;
}
