#!/usr/bin/env node
// Improved Git helper: initialize vault as git repo and push/pull (requires git)
const simpleGit = require("simple-git");
const path = require("path");
const fs = require("fs");

async function initSync(vaultDir, remote) {
  const git = simpleGit(vaultDir);
  const isRepo = await git.checkIsRepo();
  if (!isRepo) {
    await git.init();
    await git.add(".");
    await git.commit("Initial commit from MixNote");
    if (remote) {
      await git.addRemote("origin", remote).catch(()=>{});
      try { await git.push("origin", "main", ["-u"]); } catch(e){ console.log("Initial push failed, set up remote branch manually."); }
    }
    console.log("Initialized git repo in", vaultDir);
  } else {
    console.log("Vault already a git repo.");
  }
}

async function push(vaultDir, remote) {
  const git = simpleGit(vaultDir);
  try {
    await git.add(".");
    await git.commit("Sync from MixNote");
  } catch (e) {
    // no changes
  }
  if (remote) {
    try {
      await git.push("origin", "main");
    } catch (e) {
      console.log("Push failed; ensure remote exists and branch name 'main' matches.");
    }
  } else {
    console.log("No remote specified; local commits created.");
  }
}

async function pull(vaultDir) {
  const git = simpleGit(vaultDir);
  try {
    await git.pull("origin", "main");
  } catch (e) {
    console.log("Pull failed; remote missing or merge required.");
  }
}

if (require.main === module) {
  const cmd = process.argv[2];
  const vault = process.argv[3] || process.cwd();
  const remote = process.argv[4];
  if (!cmd) {
    console.log("Usage: git-sync.js <init|push|pull> [vaultDir] [remote]");
    process.exit(1);
  }
  if (cmd === "init") initSync(vault, remote);
  if (cmd === "push") push(vault, remote);
  if (cmd === "pull") pull(vault);
}