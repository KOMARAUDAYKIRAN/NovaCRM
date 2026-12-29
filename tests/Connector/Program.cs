using System.Security.Claims;
using System.Net;
using System.Text;

var settings = new ConfigurationManager();
settings["DV_TENANT"]=Guid.NewGuid().ToString();
settings["DV_CLIENT"]=Guid.NewGuid().ToString();
settings["DV_SECRET"]="fixture";
settings["DV_URL"]="https://mock.crm.dynamics.com";
using var client=new HttpClient(new Fake());
foreach (var kind in new[]{"accounts","leads","contacts"})
{
    var rows=await Dataverse.Fetch(client, settings, kind, default);
    if (rows.Count!=1 || rows[0].Name!="Sample") throw new Exception("Bad mapping");
}
settings["DV_URL"]="https://example.org";
try { await Dataverse.Fetch(client,settings,"contacts",default); throw new Exception("Invalid host accepted"); }
catch (InvalidOperationException) {}
static class Records { public static string Owner(ClaimsPrincipal _) => "fixture"; }
sealed class Fake : HttpMessageHandler
{
    protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage r,CancellationToken ct)
    {
        string body;
        if (r.Method==HttpMethod.Post && r.RequestUri!.Host=="login.microsoftonline.com")
        {
            if (!(await r.Content!.ReadAsStringAsync(ct)).Contains("client_credentials")) throw new Exception();
            body="""{"access_token":"fixture"}""";
        }
        else
        {
            if(r.Method!=HttpMethod.Get || r.RequestUri!.Host!="mock.crm.dynamics.com" ||
                r.Headers.Authorization?.ToString()!="Bearer fixture") throw new Exception();
            body=r.RequestUri.AbsolutePath.EndsWith("/accounts") ?
                """{"value":[{"name":"Sample"}]}""" : """{"value":[{"fullname":"Sample"}]}""";
        }
        return new HttpResponseMessage(HttpStatusCode.OK){Content=new StringContent(body,Encoding.UTF8,"application/json")};
    }
}
