const Form = ({ onSubmit, error, children }) => {
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">

      {error && (
        <div className="bg-bad-soft text-bad-ink px-4 py-2 rounded-control text-sm">
          {error}
        </div>
      )}

      {children}

    </form>
  );
};

export default Form;