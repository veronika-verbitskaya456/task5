if (document.getElementById("usersTableBody")) {
  import("./users.js");
} else {
  import("./auth.js");
}