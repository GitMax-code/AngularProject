using AngularProject.Server.Models;
using AngularProject.Server.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

namespace AngularProject.Server.Controllers
{

    [Route("api/[controller]")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        private readonly IConfiguration configuration;
        private readonly IUserService userService;

        public AuthController(IConfiguration configuration, IUserService userService)
        {
            this.configuration = configuration;
            this.userService = userService;
        }

        [Route("login")]
        [HttpPost]
        public async Task<IActionResult> Login([FromBody] UserLogin user)
        {
            try
            {
                Console.WriteLine("AuthController.login--------------------------------------");
                if (!string.IsNullOrEmpty(user.Username) && !string.IsNullOrEmpty(user.Password))
                {
                    var users = await userService.List();
                    var loggedUser = users.FirstOrDefault(u =>
                        u.Username == user.Username &&
                        u.Password == user.Password
                    );
                    if (loggedUser is null) return BadRequest("Invalid user credentials");

                    Claim cc = new Claim("none", "none");

                    var claimsList = new List<Claim>
                    {
                        new Claim(ClaimTypes.NameIdentifier, loggedUser.Id.ToString()),
                        new Claim(ClaimTypes.Name, loggedUser.Username),
                        new Claim(ClaimTypes.Email, loggedUser.EmailAddress),
                        new Claim(ClaimTypes.GivenName, loggedUser.GivenName),
                        new Claim(ClaimTypes.Surname, loggedUser.Surname),
                        new Claim(ClaimTypes.Role, loggedUser.Role)
                    };

                    // Après (basé sur le rôle)
                    if (loggedUser.Role == "Admin")
                    {
                        claimsList.Add(new Claim("Boss", ""));
                    }

                    var token = new JwtSecurityToken
                    (
                        issuer: configuration["Jwt:Issuer"],
                        audience: configuration["Jwt:audience"],
                        claims: claimsList,
                        expires: DateTime.UtcNow.AddDays(1),
                        notBefore: DateTime.UtcNow,
                        signingCredentials: new SigningCredentials
                        (
                            new SymmetricSecurityKey(Encoding.UTF8.GetBytes(configuration["Jwt:Key"])),
                            SecurityAlgorithms.HmacSha256
                        )
                    );

                    var tokenString = new JwtSecurityTokenHandler().WriteToken(token);
                    return Ok(tokenString); 
                }
                return BadRequest("Invalid user credentials");
            }
            catch (ArgumentException ex)
            {
                return StatusCode((int)System.Net.HttpStatusCode.InternalServerError, ex.Message);

            }
        }


    }
}
