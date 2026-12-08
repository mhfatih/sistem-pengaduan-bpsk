// Bungkus try/catch controller yang sama di mana-mana: error dari service dibalas 400 dengan { message }
export const asyncHandler = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};
