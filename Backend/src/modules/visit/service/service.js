import * as repo from "../repository/repository.js";

export const trackVisit = async () => {
  await repo.increment();
  return repo.getTodayCount();
};

export const getCount = async () => repo.getTodayCount();
