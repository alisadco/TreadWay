# Gives test results plain names, so Jenkins shows Backend, Browser and Frontend instead of file names.
# Usage: perl -i readable-results.pl TEST-*.xml
use strict;
use warnings;
undef $/;    # read each file whole

# "badInputIsExplained" and "bad_input_is_explained" become "Bad input is explained"
sub words {
    my ($text) = @_;
    $text =~ s/_/ /g;
    $text =~ s/(?<=[A-Za-z0-9])([A-Z])/' ' . lc $1/ge;
    return ucfirst $text;
}

sub rename_test {
    my ($tag) = @_;
    my ($class) = $tag =~ / classname="([^"]*)"/ or return $tag;
    my ($name) = $tag =~ / name="([^"]*)"/ or return $tag;

    if ($class =~ /^com\.treadbay\.backend\.(?:\w+\.)?(\w+?)(IT|Tests?)$/) {
        $class = 'Backend.' . words($1) . ($2 eq 'IT' ? ' (API)' : '');
        $name =~ s/\(.*?\)\[(\d+)\].*/ $1/;    # "goodPhones(String)[1]" is example 1
        $name = words($name);
    } elsif ($class =~ m{^src/(?:.*/)?(\w+)\.test\.jsx?$}) {
        $class = 'Frontend.' . words($1);
        $name = ucfirst $name;
    } elsif ($class =~ /^test_(\w+)$/) {
        $class = 'Browser.' . words($1);
        $name =~ s/^test_//;
        $name = words($name);
    }
    $tag =~ s/ classname="[^"]*"/ classname="$class"/;
    $tag =~ s/ name="[^"]*"/ name="$name"/;
    return $tag;
}

while (<>) {
    s/(<testcase\b[^>]*)/rename_test($1)/ge;
    print;
}
