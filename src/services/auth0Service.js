const getDomain = () => {
  if (!process.env.AUTH0_ISSUER_BASE_URL) {
    throw new Error("AUTH0_ISSUER_BASE_URL is not defined in .env");
  }
  return process.env.AUTH0_ISSUER_BASE_URL.replace(/\/$/, "");
};

export async function registerAuth0(name, email, password) {
  const res = await fetch(`${getDomain()}/dbconnections/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: process.env.AUTH0_CLIENT_ID,
      email,
      password,
      name,
      connection:
        process.env.AUTH0_CONNECTION || "Username-Password-Authentication",
    }),
  });

  const data = await res.json();

  if (!res.ok) {
    throw {
      statusCode: res.status === 400 ? 409 : res.status,
      message: data.description || data.message || "Auth0 registration failed",
      isOperational: true,
    };
  }

  return data;
}

export async function loginAuth0(email, password) {
  const res = await fetch(`${getDomain()}/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      grant_type: "password",
      username: email,
      password,
      client_id: process.env.AUTH0_CLIENT_ID,
      client_secret: process.env.AUTH0_CLIENT_SECRET,
      scope: "openid profile email",
    }),
  });

  const tokens = await res.json();

  if (!res.ok) {
    throw {
      statusCode: 401,
      message: tokens.error_description || "Invalid email or password",
      isOperational: true,
    };
  }

  const userRes = await fetch(`${getDomain()}/userinfo`, {
    headers: { Authorization: `Bearer ${tokens.access_token}` },
  });

  if (!userRes.ok) {
    throw {
      statusCode: 401,
      message: "Failed to fetch user profile from Auth0",
      isOperational: true,
    };
  }

  return userRes.json();
}

export async function sendPassResetAuth0(email) {
  const res = await fetch(`${getDomain()}/dbconnections/change_password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: process.env.AUTH0_CLIENT_ID,
      email,
      connection:
        process.env.AUTH0_CONNECTION || "Username-Password-Authentication",
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw {
      statusCode: 400,
      message: text || "Failed to send password reset email",
      isOperational: true,
    };
  }
}

async function getManagementToken() {
  const res = await fetch(`${getDomain()}/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: process.env.AUTH0_CLIENT_ID,
      client_secret: process.env.AUTH0_CLIENT_SECRET,
      audience: `${getDomain()}/api/v2/`,
      grant_type: "client_credentials",
    }),
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(
      data.error_description || "Failed to get Auth0 Management API token",
    );
  }

  return data.access_token;
}

export async function deleteUsersAuth0(emails) {
  if (!Array.isArray(emails) || emails.length === 0) return;

  const token = await getManagementToken();
  const domain = getDomain();

  for (const email of emails) {
    const searchRes = await fetch(
      `${domain}/api/v2/users-by-email?email=${encodeURIComponent(email)}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      },
    );

    const auth0Users = await searchRes.json();

    if (Array.isArray(auth0Users)) {
      for (const u of auth0Users) {
        await fetch(`${domain}/api/v2/users/${encodeURIComponent(u.user_id)}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        });
      }
    }
  }
}
