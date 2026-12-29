"""Check the real launch options with fake sockets and no GUI or LAN listener."""
import contextlib
import io
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
import launch


class EntryPoints(unittest.TestCase):
    def check_launch(self, args, expected, addresses=(), choice="", reused=False):
        host, port, path = expected
        with (patch.object(sys, "argv", ["launch.py", *args]),
              patch.object(launch, "Host") as service,
              patch.object(launch, "is_ours", return_value=True) as owns,
              patch.object(launch, "local_addresses", return_value=list(addresses)) as ips,
              patch.object(launch, "show") as show,
              patch("builtins.input", return_value=choice),
              contextlib.redirect_stdout(io.StringIO())):
            if reused:
                service.side_effect = OSError("in use")
            launch.main()
            self.assertEqual(service.call_args.args[0], (host, port))
            self.assertEqual(service.call_args.args[1].keywords["directory"], str(launch.GAME))
            if "--lan" not in args:
                ips.assert_not_called()
            if "--no-browser" in args:
                show.assert_not_called()
            else:
                show.assert_called_once_with(f"http://{host}:{port}{path}")
            if reused:
                owns.assert_called_once_with(host, port)
            else:
                owns.assert_not_called()
                service.return_value.serve_forever.assert_called_once_with()

    def test_home_and_shortcuts(self):
        for flag, path in (("", "/heya.html"), ("--town", "/index.html"),
                           ("--manor", "/manor.html"), ("--hammer", "/hammer.html"),
                           ("--fair", "/index.html?fair=open"), ("--phone", "/phone.html")):
            with self.subTest(flag=flag):
                self.check_launch([flag] if flag else [], ("127.0.0.1", 52992, path))

    def test_only_explicit_lan(self):
        addresses = ["10.7.8.2", "192.168.38.22"]
        self.check_launch(["--lan", "--phone"], (addresses[1], 52993, "/phone.html"), addresses, "2")
        self.check_launch(["--lan"], (addresses[0], 52993, "/manor.html"), addresses)
        self.check_launch(["--lan", "--phone"], (addresses[0], 52993, "/phone.html"), addresses, reused=True)
        self.check_launch(["--phone", "--port", "55555", "--no-browser"], ("127.0.0.1", 55555, "/phone.html"))

    def test_no_address_or_invalid_choice_does_not_bind(self):
        with (patch.object(sys, "argv", ["launch.py", "--phone", "--lan"]),
              patch.object(launch, "Host") as service,
              patch.object(launch, "local_addresses") as ips,
              patch("builtins.input", return_value="3"),
              contextlib.redirect_stdout(io.StringIO())):
            for addresses in ([], ["192.168.1.1", "10.0.0.2"]):
                ips.return_value = addresses
                with self.assertRaises(SystemExit):
                    launch.main()
            service.assert_not_called()

    def test_only_private_ipv4_choices(self):
        examples = ["127.0.0.1", "169.254.8.5", "172.15.1.2", "172.32.0.1",
                    "192.168.20.22", "172.31.8.7", "10.1.2.3", "10.1.2.3"]
        with patch.object(launch.socket, "getaddrinfo", return_value=[(0, 0, 0, "", (ip, 0)) for ip in examples]):
            self.assertEqual(launch.local_addresses(), ["10.1.2.3", "172.31.8.7", "192.168.20.22"])


if __name__ == "__main__":
    unittest.main(verbosity=2)
