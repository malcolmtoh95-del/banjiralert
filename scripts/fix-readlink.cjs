/* eslint-disable @typescript-eslint/no-require-imports */
// Some Windows workspace filesystems report EISDIR when readlink is called on
// a regular file. Node and webpack expect EINVAL for that case. Normal filesystems
// are unaffected; this only normalizes the unexpected error code.
const fs = require("node:fs");
process.env.NEXT_IGNORE_INCORRECT_LOCKFILE ??= "1";

function normalize(error) {
  if (error?.code === "EISDIR") error.code = "EINVAL";
  return error;
}

const originalReadlink = fs.readlink.bind(fs);
fs.readlink = (path, ...args) => {
  const callback = args.pop();
  return originalReadlink(path, ...args, (error, value) => callback(normalize(error), value));
};

const originalReadlinkSync = fs.readlinkSync.bind(fs);
fs.readlinkSync = (path, options) => {
  try {
    return originalReadlinkSync(path, options);
  } catch (error) {
    throw normalize(error);
  }
};

const originalPromiseReadlink = fs.promises.readlink.bind(fs.promises);
fs.promises.readlink = async (path, options) => {
  try {
    return await originalPromiseReadlink(path, options);
  } catch (error) {
    throw normalize(error);
  }
};
