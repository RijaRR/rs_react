import { BasicField } from "./BasicField";
import { RepeaterField } from "./RepeaterField";
import { SummaryField } from "./SummaryField";

const FIELD_COMPONENTS = {
  repeater: RepeaterField,
  summary: SummaryField
};

export function FieldRenderer(props) {
  const Component = FIELD_COMPONENTS[props.field.type] || BasicField;
  return <Component {...props} />;
}
