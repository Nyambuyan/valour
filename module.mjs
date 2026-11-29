// @ts-check
import { appRoot } from "@prisma/composer";
import myFashionStoreService from "./service.mjs";

export default appRoot("valour", ({ provision }) => {
  provision(myFashionStoreService, { id: "myfashionstore" });
});
