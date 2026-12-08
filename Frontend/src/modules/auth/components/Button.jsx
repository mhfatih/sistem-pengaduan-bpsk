import { buttonClass } from "../../../ui";

const Button = ({ loading, text }) => {
  return (
    <button type="submit" disabled={loading} className={buttonClass({ variant: "primary", size: "lg", block: true })}>
      {loading ? "Memuat..." : text}
    </button>
  );
};

export default Button;
