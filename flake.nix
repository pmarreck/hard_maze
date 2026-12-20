{
  description = "HardMaze offline web game";
  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";

  outputs = { self, nixpkgs }:
    let
      each = nixpkgs.lib.genAttrs [ "x86_64-linux" "aarch64-linux" "aarch64-darwin" ];
      provenance = {
        version = "1.0.0";
        commit = self.rev or null;
        revision = if self ? rev && self ? revCount
          then "r${toString self.revCount}-${builtins.substring 0 6 self.rev}"
          else "unavailable";
      };
    in {
      packages = each (system:
        let pkgs = nixpkgs.legacyPackages.${system}; in {
          default = pkgs.runCommand "hardmaze-${provenance.version}" {
            nativeBuildInputs = [ pkgs.nodejs ];
            strictDeps = true;
          } ''
            mkdir "$out"
            install -m644 ${./web}/* "$out/"
            install -m644 ${./LICENSE} "$out/license.txt"
            echo '${builtins.toJSON provenance}' > "$out/build.json"
            node ${./package.mjs} "$out"
          '';
          runtime = pkgs.nodejs;
          browser-tests = pkgs.writeShellScriptBin "check-browser" ''
            export DRIVER=${pkgs.playwright-driver}
            export CHROMIUM=${pkgs.chromium}/bin/chromium
            exec ${pkgs.nodejs}/bin/node tests/browser.mjs
          '';
        });
      checks = each (system: { inherit (self.packages.${system}) default; });
    };
}
