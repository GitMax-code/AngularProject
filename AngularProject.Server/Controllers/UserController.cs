using AngularProject.Server.Models;
using AngularProject.Server.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;


namespace AngularProject.Server.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class UserController : ControllerBase
    {
        private readonly IUserService _userService;
        private readonly ILogger<UserController> _logger;

        public UserController(IUserService userService, ILogger<UserController> logger)
        {
            _userService = userService;
            _logger = logger;
        }

        // GET: api/User
        [HttpGet("list")]
        //[Authorize(Roles = "Admin")]
        public async Task<IActionResult> List()
        {
            try
            {
                var events = await Task.Run(() => _userService.List());
                
                return Ok(events);
            }
            catch (ArgumentException ex)
            {
                return StatusCode((int)System.Net.HttpStatusCode.InternalServerError, ex.Message);

            }
        }

        // GET: api/User/5
        [HttpGet("{id:int}")]
        [AllowAnonymous]
        // [Authorize(Roles = "Admin, Standard")]
        public async Task<ActionResult<User>> Get(int id)
        {
            var user = await _userService.Get(id);
            if (user is null) return NotFound();
            return Ok(user);
        }

        // POST: api/User
        [HttpPost]
        [AllowAnonymous]
        public async Task<ActionResult<User>> Create([FromBody] User newUser)
        {
            // Validate model binding
            if (!ModelState.IsValid)
            {
                _logger.LogWarning("Invalid model state when creating user: {@ModelState}", ModelState);
                return BadRequest(ModelState);
            }

            try
            {
                // TODO: Hash password here (or in service) before saving.
                var created = await _userService.Create(newUser);
                return CreatedAtAction(nameof(Get), new { id = created.Id }, created);
            }
            catch (ArgumentException ex)
            {
                _logger.LogError(ex, "Argument error while creating user");
                return BadRequest(ex.Message);
            }
            catch (DbUpdateException ex)
            {
                // likely database problem (constraints, connection, etc.)
                _logger.LogError(ex, "Database update error while creating user");
                return StatusCode(500, "Database error creating user");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Unexpected error while creating user");
                return StatusCode(500, "Internal server error creating user");
            }
        }

        // PUT: api/User/5
        [HttpPut("{id:int}")]
        // [Authorize(Roles = "Admin")]
        public async Task<ActionResult<User>> Update(int id, [FromBody] User user)
        {
            if (id != user.Id) return BadRequest("Id mismatch");

            var updated = await _userService.Update(user);
            if (updated is null) return NotFound();
            return Ok(updated);
        }

        // DELETE: api/User/5
        [HttpDelete("{id:int}")]
        // [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Delete(int id)
        {
            var deleted = await _userService.Delete(id);
            if (!deleted) return NotFound();
            return NoContent();
        }

        // GET: api/User/current
        [HttpGet("current")]
        [Authorize] // L'utilisateur doit être authentifié
        public async Task<ActionResult<User>> GetCurrentUser()
        {
            try
            {
                // Récupère l'ID de l'utilisateur depuis le token JWT
                var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

                if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out int userId))
                {
                    return Unauthorized("Utilisateur non identifié");
                }

                var user = await _userService.Get(userId);
                if (user is null) return NotFound("Utilisateur non trouvé");

                // Ne retournez pas le mot de passe pour des raisons de sécurité
                user.Password = null;
                return Ok(user);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Erreur lors de la récupération de l'utilisateur courant");
                return StatusCode(500, "Erreur interne du serveur");
            }
        }
    }
}