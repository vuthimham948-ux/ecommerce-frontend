# Dual-Mode (Offline + API) Pattern

This is the most notable architectural pattern in the project. Every data operation checks a global `API_MODE` flag and forks between localStorage and API calls.

## How It Works

```js
// js/api.js
var API_MODE = false;

function checkHealth() {
    fetch('/api/health')
        .then(function(res) { 
            API_MODE = true; 
        })
        .catch(function() { 
            API_MODE = false; 
        });
}
```

## Data Flow

### Local Mode (default)
```
User Action → localStorage (getFromStorage/setToStorage in utils.js)
                ↕
            Hardcoded products array (products.js)
```

### API Mode (when server is running)
```
User Action → apiRequest() → Express Route → SQLite DB
                ↕
            Response parsed, stored in global variables
```

## Example: Authentication

```js
// utils.js
function login(email, password) {
    if (API_MODE) {
        return apiRequest('/api/auth/login', 'POST', { email, password });
    } else {
        var users = getFromStorage('users') || [];
        var user = users.find(function(u) { return u.email === email; });
        // validate password, set currentUser, etc.
    }
}
```

## Benefits
- **Zero-dependency demo** - Open index.html and everything works
- **Graceful degradation** - If API fails, app still functions
- **Same UX** - both paths produce identical UI output

## Pattern to Use in Your Own Projects
1. Abstract storage behind a uniform interface (`getFromStorage`/`setToStorage`)
2. Check availability at startup with a health endpoint
3. Fork data operations based on the mode flag
4. Keep UI rendering logic independent of the data source
